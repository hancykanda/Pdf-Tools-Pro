import { NextRequest } from 'next/server';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer';
import { clientIp, rateLimitN } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const maxDuration = 120;

const R2_BASE = 'https://cdn.zevpdf.com/exam-results';
const LAUNCH_ARGS = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--hide-scrollbars',
  '--mute-audio',
];

/** Fetch the verbatim HTM from R2 (with flat/results fallback candidates). */
async function fetchFromR2(rel: string): Promise<{ buf: Buffer; candidate: string } | null> {
  const segs = rel.split('/');
  const candidates = [
    rel,
    rel.replace(/\/results\/results\//, '/results/'),
    segs.length > 2 ? `${segs[0]}/${segs[segs.length - 1]}` : '',
    segs.length > 2 ? `${segs[0]}/results/${segs[segs.length - 1]}` : '',
  ].filter((v, i, a) => v && a.indexOf(v) === i);
  for (const cand of candidates) {
    try {
      const res = await fetch(`${R2_BASE}/${cand}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfViewerPdf/1.0)' },
        signal: AbortSignal.timeout(25000),
        cache: 'no-store',
      });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length) return { buf, candidate: cand };
    } catch { /* try next candidate */ }
  }
  return null;
}

/**
 * GET /api/results-pdf?path=SFNA2026/results/ps0101001.htm
 * Downloads the HTM from R2 into a temp folder on this server, converts it to
 * PDF with headless Chromium (same engine as /api/tools/html-to-pdf), sends
 * the PDF to the browser, and ALWAYS deletes the temp folder (HTM + PDF)
 * in the finally block. Nothing is kept on the server.
 */
export async function GET(request: NextRequest) {
  const relRaw = request.nextUrl.searchParams.get('path') || '';
  const rel = relRaw.replace(/^\/+/, '');
  if (!rel || rel.split('/').some((s) => s === '..' || s === '.') || !/\.(htm|html)$/i.test(rel)) {
    return Response.json({ error: 'Invalid result path' }, { status: 400 });
  }

  const ip = clientIp(request);
  if (!(await rateLimitN(`viewer-pdf:${ip}`, 20, 60_000))) {
    return Response.json({ error: 'Too many requests — please try again shortly.' }, { status: 429 });
  }

  let tmpDir: string | null = null;
  let browser: Awaited<ReturnType<typeof puppeteer.launch>> | null = null;
  try {
    const got = await fetchFromR2(rel);
    if (!got) return Response.json({ error: 'Result file not found on R2' }, { status: 404 });

    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'zv-viewer-'));
    const srcPath = path.join(tmpDir, 'source.htm');
    await fs.writeFile(srcPath, got.buf);

    browser = await puppeteer.launch({
      headless: true,
      args: LAUNCH_ARGS,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    });
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(45_000);
    await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
    await page.goto(`file://${srcPath}`, { waitUntil: 'load', timeout: 45_000 });
    await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
    await page.emulateMediaType('screen');

    const pdf = await page.pdf({
      format: 'A4',
      landscape: false,
      printBackground: true,
      scale: 1,
      preferCSSPageSize: false,
      margin: { top: '12mm', right: '10mm', bottom: '16mm', left: '10mm' },
      displayHeaderFooter: true,
      headerTemplate: '<span></span>',
      footerTemplate:
        '<div style="width:100%;text-align:center;font-family:Arial,sans-serif;font-size:8px;color:#5c0632;">' +
        '<strong>Download more in www.zevpdf.com</strong></div>',
    });
    const pdfBuf = Buffer.from(pdf);
    const name = `${rel.split('/').filter(Boolean).slice(-2).join('-').replace(/\.htm(l)?$/i, '') || 'necta-results'}.pdf`;

    return new Response(new Uint8Array(pdfBuf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${name.replace(/[\r\n"\\]/g, '')}"`,
        'Content-Length': String(pdfBuf.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('[results-pdf]', err);
    return Response.json({ error: 'Could not generate PDF for this result page.' }, { status: 502 });
  } finally {
    if (browser) await browser.close().catch(() => undefined);
    if (tmpDir) await fs.rm(tmpDir, { recursive: true, force: true }).catch(() => undefined);
  }
}
