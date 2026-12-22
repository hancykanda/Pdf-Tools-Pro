import { NextRequest } from 'next/server';
import puppeteer, { type Browser, type PaperFormat } from 'puppeteer';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimitN } from '@/lib/ratelimit';
import { COUNTRY_CONFIG, type CvCountry } from '@/lib/cv/countries';
import { cvIsPremium } from '@/lib/cv/premium';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

const MAX_HTML_BYTES = 2 * 1024 * 1024; // 2 MB of HTML is far more than any CV needs
const NAVIGATION_TIMEOUT_MS = 45_000;

/** Same launch pattern as /api/tools/html-to-pdf (root-safe Chromium args). */
const LAUNCH_ARGS = [
  '--no-sandbox',
  '--disable-setuid-sandbox',
  '--disable-dev-shm-usage',
  '--disable-gpu',
  '--hide-scrollbars',
  '--mute-audio',
];

class CvRenderError extends Error {
  readonly status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'CvRenderError';
    this.status = status;
  }
}

/** Hosts allowed for remote resources (web fonts only). Everything else must be inline/data:. */
const ALLOWED_REMOTE_HOSTS = new Set(['fonts.googleapis.com', 'fonts.gstatic.com']);

/**
 * Basic HTML safety for a document we render server-side:
 * no scripts, frames or event handlers; remote URLs only for web fonts.
 */
function assertSafeHtml(html: string): void {
  if (/<script[\s>]/i.test(html) || /javascript:/i.test(html)) {
    throw new CvRenderError('Scripts are not allowed in CV documents.');
  }
  if (/<(iframe|object|embed|form|input|button)[\s>]/i.test(html)) {
    throw new CvRenderError('Interactive elements are not allowed in CV documents.');
  }
  if (/\son[a-z]+\s*=/i.test(html)) {
    throw new CvRenderError('Event handler attributes are not allowed in CV documents.');
  }
  const urlRe = /(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)["']?\s*\)/gi;
  let match: RegExpExecArray | null;
  while ((match = urlRe.exec(html)) !== null) {
    const raw = (match[1] ?? match[2] ?? '').trim();
    if (!raw) continue;
    if (raw.startsWith('data:') || raw.startsWith('#')) continue;
    if (/^https?:\/\//i.test(raw) || raw.startsWith('//')) {
      let host = '';
      try {
        host = new URL(raw.startsWith('//') ? `https:${raw}` : raw).hostname.toLowerCase();
      } catch {
        throw new CvRenderError('Invalid resource URL in CV document.');
      }
      if (!ALLOWED_REMOTE_HOSTS.has(host)) {
        throw new CvRenderError('Remote resources are not allowed (web fonts only). Use inline styles and data-URL images.');
      }
    }
  }
}

/** Small fixed footer + faint diagonal watermark, repeated on every printed page. */
const FREE_WATERMARK = `
<style>
.cv-free-mark {
  position: fixed; top: 45%; left: 0; right: 0; z-index: 2147483647;
  text-align: center; pointer-events: none;
  transform: rotate(-28deg);
  font: 700 34px Arial, sans-serif; letter-spacing: 0.08em;
  color: rgba(30, 30, 30, 0.055); white-space: nowrap;
}
.cv-free-footer {
  position: fixed; bottom: 3mm; left: 0; right: 0; z-index: 2147483647;
  text-align: center; pointer-events: none;
  font: 400 7.5px Arial, sans-serif; color: #9a9a9a;
}
</style>
<div class="cv-free-mark" aria-hidden="true">ZevPdf CV — free template</div>
<div class="cv-free-footer" aria-hidden="true">Created with the free ZevPdf CV builder — zevpdf.com</div>
`;

function injectWatermark(html: string): string {
  if (/<\/body>/i.test(html)) return html.replace(/<\/body>/i, `${FREE_WATERMARK}</body>`);
  return html + FREE_WATERMARK;
}

function paperFor(country: string | undefined, override: unknown): PaperFormat {
  const raw = typeof override === 'string' ? override.toLowerCase() : '';
  if (raw === 'a4' || raw === 'letter') return raw;
  const configured = country ? String(COUNTRY_CONFIG[country as CvCountry]?.paper ?? 'a4').toLowerCase() : 'a4';
  return configured === 'letter' ? 'letter' : 'a4';
}

function safeFilename(name: unknown): string {
  const base = typeof name === 'string' ? name : 'cv';
  const cleaned = base.replace(/\.[a-z0-9]+$/i, '').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');
  return (cleaned || 'cv').slice(0, 80);
}

async function renderPdf(html: string, format: PaperFormat): Promise<Buffer> {
  let browser: Browser | null = null;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: LAUNCH_ARGS,
      executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    });
    const page = await browser.newPage();
    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT_MS);
    await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load', timeout: NAVIGATION_TIMEOUT_MS });
    await page.evaluate(() => document.fonts?.ready).catch(() => undefined);
    // CV templates ship print CSS (@page size + margins) — honour it.
    await page.emulateMediaType('print');
    const pdf = await page.pdf({
      format,
      margin: { top: '0', right: '0', bottom: '0', left: '0' },
      printBackground: true,
      preferCSSPageSize: true,
    });
    return Buffer.from(pdf);
  } finally {
    if (browser) {
      await browser.close().catch(() => {
        /* best effort */
      });
    }
  }
}

export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;
  const ip = clientIp(request);
  if (!(await rateLimitN(`cv-render-pdf:${ip}`, 20, 60_000))) {
    return Response.json({ error: 'Too many requests' }, { status: 429 });
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.html !== 'string' || !body.html.trim()) {
      throw new CvRenderError('A non-empty "html" field is required.');
    }
    if (body.html.length > MAX_HTML_BYTES) {
      throw new CvRenderError('CV document is too large (max 2 MB of HTML).', 413);
    }
    assertSafeHtml(body.html);

    const country = typeof body.country === 'string' ? body.country.toLowerCase() : undefined;
    const format = paperFor(country, body.paper);
    const premium = await cvIsPremium();
    const html = premium ? body.html : injectWatermark(body.html);
    const pdf = await renderPdf(html, format);
    const filename = safeFilename(body.filename);

    return new Response(new Uint8Array(pdf), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${filename}.pdf"`,
        'Content-Length': String(pdf.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    if (error instanceof CvRenderError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error('CV render-pdf error:', error);
    const message = error instanceof Error ? error.message : '';
    if (/Failed to launch|Could not find (Chrome|browser)|ENOENT/i.test(message)) {
      return Response.json(
        { error: 'The PDF renderer (headless Chromium) is unavailable on this server.' },
        { status: 503 },
      );
    }
    if (/timeout/i.test(message)) {
      return Response.json({ error: 'Rendering took too long. Try a simpler document.' }, { status: 504 });
    }
    return Response.json({ error: 'Failed to render the CV to PDF.' }, { status: 500 });
  }
}