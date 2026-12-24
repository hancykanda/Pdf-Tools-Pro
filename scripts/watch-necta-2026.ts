/**
 * Watch for NECTA 2026 SFNA & FTNA results (released 11:00 EAT) starting 10:00 EAT.
 * Polls candidate official URLs every 30 seconds. On detection, mirrors the entire
 * branch verbatim as .htm.gz, uploads to R2 in parallel (Content-Encoding: gzip),
 * writes ExamResultArchive in DB, and sends ntfy alerts. Designed to finish <15 min.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { PrismaClient } from '@prisma/client';

// Load .env (tsx does not auto-load it)
async function loadEnv() {
  const envText = await fs.readFile(path.resolve(process.cwd(), '.env'), 'utf8').catch(() => '');
  for (const line of envText.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

const LOCAL = path.resolve(process.cwd(), 'public', 'exam-results');
const CDN_BASE = 'https://cdn.zevpdf.com';
const NTFY = 'https://ntfy.sh/zev_root_vps6444384';
const POLL_MS = 30_000;
const DL_CONC = 250;
const UP_CONC = 250;

const s3 = new S3Client({
  region: process.env.S3_REGION || 'auto',
  endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  credentials: {
    accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
  },
});
const prisma = new PrismaClient();

function log(msg: string) {
  console.log(`[${new Date().toISOString()}] ${msg}`);
}
async function ntfy(msg: string) {
  try { await fetch(NTFY, { method: 'POST', body: msg, headers: { Tags: 'rotating_light' }, signal: AbortSignal.timeout(10000) }); }
  catch { /* best effort */ }
}

const HOSTS = ['https://matokeo.necta.go.tz', 'https://onlinesys.necta.go.tz'];
function candidates(exam: 'SFNA' | 'FTNA'): string[] {
  const low = exam.toLowerCase();
  const out: string[] = [];
  for (const host of HOSTS) {
    for (const dir of [`/${low}/results/`, `/${low}/`]) {
      for (const file of [`${low}.htm`, 'index.htm']) {
        out.push(`${host}/results/2026${dir}${file}`);
      }
      out.push(`${host}/results/2026${dir}`);
    }
  }
  return out;
}

/** Strict detection: the page's own <h3> heading must name the exam AND 2026.
 *  Loose body matching falsely accepted stale 2023 result pages containing
 *  "2026" in centre codes or links. */
function valid2026Heading(html: string, exam: 'SFNA' | 'FTNA'): boolean {
  const heads = ((html.match(/<h[13][^>]*>([\s\S]*?)<\/h[13]>/gi) || []).join(' '));
  const head = heads.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').toUpperCase();
  const examOk = exam === 'SFNA'
    ? /STANDARD FOUR NATIONAL ASSESSMENT|\bSFNA\b/.test(head)
    : /FORM TWO NATIONAL ASSESSMENT|\bFTNA\b/.test(head);
  return examOk && /\b2026\b/.test(head) && /RESULTS/.test(head);
}

async function probe(url: string, exam?: 'SFNA' | 'FTNA', requireHeading = true): Promise<{ html: string; buf: Buffer } | null> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfResultsWatch/1.0)' } });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    const html = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    const up = html.toUpperCase();
    if (buf.length < 500) return null;
    if (!up.includes('NATIONAL EXAMINATIONS COUNCIL OF TANZANIA')) return null;
    if (!/\.htm(l)?/i.test(html)) return null;
    if (exam && requireHeading && !valid2026Heading(html, exam)) return null;
    return { html, buf };
  } catch { return null; }
}

function links(html: string, from: string, prefix: string): string[] {
  const out: string[] = [];
  const re = /href\s*=\s*["']?([^"'\s>]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const raw = m[1].trim().replace(/\\/g, '/');
    if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || /^\/(css|js|wp-|images)/i.test(raw)) continue;
    try {
      const u = new URL(raw, from);
      let s = u.toString().split('#')[0];
      if (s.startsWith('http://')) s = 'https://' + s.slice('http://'.length);
      if (!s.startsWith(prefix) || !/\.(htm|html)$/i.test(s)) continue;
      out.push(s);
    } catch { /* ignore */ }
  }
  return out;
}

async function mirrorAndPublish(exam: 'SFNA' | 'FTNA', detectedUrl: string, firstHtml: string, firstBuf: Buffer) {
  const started = Date.now();
  const dirName = `${exam}2026`;
  const u = new URL(detectedUrl);
  const isResultsSubdir = /\/results\/$/i.test(u.pathname) || u.pathname.toLowerCase().includes('/results/');
  const sub = isResultsSubdir ? 'results' : '';
  const prefix = `${u.origin}${u.pathname.slice(0, u.pathname.lastIndexOf('/') + 1)}`;
  const outDir = path.join(LOCAL, dirName, sub);
  await fs.mkdir(outDir, { recursive: true });

  const entryFile = path.basename(u.pathname);
  const entryRel = sub ? `${sub}/${entryFile}` : entryFile;
  const seen = new Set<string>([detectedUrl]);
  const queue: string[] = []; // detectedUrl is stored directly below
  const uploadQueue: { key: string; buf: Buffer }[] = [];
  const uploadedKeys = new Set<string>();
  let downloaded = 0;
  let uploaded = 0;
  let failed = 0;

  async function store(url: string, text: string, buf: Buffer) {
    const rel = url.slice(prefix.length).replace(/\\/g, '/');
    if (!rel || rel.includes('..')) return;
    const dest = path.join(outDir, rel + '.gz');
    try { await fs.access(dest); } catch {
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, zlib.gzipSync(buf, { level: 6 }));
    }
    downloaded++;
    const key = `exam-results/${dirName}/${sub ? sub + '/' : ''}${rel}`;
    if (!uploadedKeys.has(key)) { uploadedKeys.add(key); uploadQueue.push({ key, buf }); }
    const found = links(text, url, prefix);
    if (downloaded <= 3) log(`${dirName} store(${rel}) found ${found.length} links`);
    for (const next of found) if (!seen.has(next)) { seen.add(next); queue.push(next); }
  }

  async function uploader() {
    while (uploadQueue.length) {
      const item = uploadQueue.shift();
      if (!item) break;
      let ok = false;
      for (let i = 0; i < 3 && !ok; i++) {
        try {
          await s3.send(new PutObjectCommand({
            Bucket: process.env.S3_BUCKET, Key: item.key, Body: item.buf,
            ContentType: 'text/html; charset=utf-8', ContentEncoding: 'gzip',
            CacheControl: 'public, max-age=3600',
          }));
          ok = true;
        } catch { await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
      }
      if (ok) uploaded++; else failed++;
      if ((uploaded + failed) % 1000 === 0) log(`${dirName} uploaded ${uploaded}/${uploadedKeys.size}`);
    }
  }

  await store(detectedUrl, firstHtml, firstBuf);
  await Promise.all([
    ...Array.from({ length: DL_CONC }, async () => {
      while (queue.length) {
        const url = queue.shift();
        if (!url) break;
        try {
          const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfResultsWatch/1.0)' } });
          if (!r.ok) continue;
          const buf = Buffer.from(await r.arrayBuffer());
          await store(url, new TextDecoder('utf-8', { fatal: false }).decode(buf), buf);
        } catch { /* retry by next poller if needed */ }
        if (downloaded % 1000 === 0) log(`${dirName} downloaded ${downloaded}, queue ${queue.length}`);
      }
    }),
    ...Array.from({ length: UP_CONC }, () => uploader()),
  ]);
  // Drain any final upload items
  await Promise.all(Array.from({ length: UP_CONC }, () => uploader()));

  // Root hardlinks (cost ~0 disk) so both entry and results/ paths resolve
  const rootDir = path.join(LOCAL, dirName);
  if (sub) {
    for (const f of await fs.readdir(outDir)) {
      try { await fs.link(path.join(outDir, f), path.join(rootDir, f)); } catch { /* exists */ }
    }
  }

  // Verify real 2026 result pages among downloaded children before publishing.
  let verifiedChildren = 0;
  const samples = (await fs.readdir(outDir)).filter((f) => /\.htm(l)?\.gz$/i.test(f)).slice(0, 5);
  for (const f of samples) {
    const txt = zlib.gunzipSync(await fs.readFile(path.join(outDir, f))).toString('utf8');
    if (valid2026Heading(txt, exam)) verifiedChildren++;
  }
  if (downloaded < 50 || verifiedChildren === 0) {
    log(`${dirName} INCOMPLETE (${downloaded} pages, ${verifiedChildren} verified 2026 children) — will retry on next poll`);
    return false;
  }

  await prisma.examResultArchive.upsert({
    where: { dir: dirName },
    create: {
      dir: dirName, exam, year: 2026, entry: entryRel,
      r2BaseUrl: `${CDN_BASE}/exam-results/${dirName}/`,
      sourceUrl: detectedUrl, origin: 'NECTA', fileCount: uploadedKeys.size,
    },
    update: {
      entry: entryRel, sourceUrl: detectedUrl, fileCount: uploadedKeys.size,
      r2BaseUrl: `${CDN_BASE}/exam-results/${dirName}/`,
    },
  });
  const secs = Math.round((Date.now() - started) / 1000);
  log(`${dirName} DONE: ${downloaded} downloaded, ${uploaded} uploaded, ${failed} failed in ${secs}s`);
  await ntfy(`NECTA 2026 ${exam} LIVE: ${downloaded} files mirrored & uploaded to R2/DB in ${secs}s (failed ${failed}). Entry: /exam-results/${dirName}/${entryRel}`);
  return failed === 0;
}

// Wait until 10:00 EAT (07:00 UTC) before polling.
async function waitUntilTenEat() {
  const nowUtc = new Date();
  const eatNow = new Date(nowUtc.getTime() + 3 * 3600_000);
  const target = Date.UTC(eatNow.getUTCFullYear(), eatNow.getUTCMonth(), eatNow.getUTCDate(), 7, 0, 0);
  const ms = target - nowUtc.getTime();
  if (ms > 0) {
    log(`Waiting ${Math.round(ms / 60000)} min until 10:00 EAT`);
    await new Promise((r) => setTimeout(r, ms));
  }
}

async function main() {
  await loadEnv();
  await fs.mkdir(LOCAL, { recursive: true });
  await waitUntilTenEat();
  log('Polling NECTA 2026 SFNA & FTNA every 30s');
  await ntfy('NECTA 2026 SFNA/FTNA watcher started (10:00 EAT, every 30s)');

  const done = new Set<'SFNA' | 'FTNA'>();
  const running = new Set<'SFNA' | 'FTNA'>();
  const lastReject = new Map<'SFNA' | 'FTNA', number>();
  while (done.size < 2) {
    for (const exam of ['SFNA', 'FTNA'] as const) {
      if (done.has(exam) || running.has(exam)) continue;
      for (const url of candidates(exam)) {
        // FTNA's index page still carries a 2023 heading while its school pages are 2026,
        // so we allow the entry for FTNA and rely strictly on 2026 child validation.
        const hit = await probe(url, exam, exam !== 'FTNA');
        if (!hit) continue;
        let entryUrl = url;
        let entryHtml = hit.html;
        let entryBuf = hit.buf;
        if (url.endsWith('/')) {
          const first = links(hit.html, url, new URL(url).toString());
          const pick = first.find((x) => /sfna|ftna|index|reg_/i.test(x)) || first[0];
          if (!pick) continue;
          const got = await probe(pick, exam, exam !== 'FTNA');
          if (!got) continue;
          entryUrl = pick; entryHtml = got.html; entryBuf = got.buf;
        }
        // Strict preflight: child result pages must genuinely carry 2026 headings.
        const prefix = `${new URL(entryUrl).origin}${new URL(entryUrl).pathname.slice(0, new URL(entryUrl).pathname.lastIndexOf('/') + 1)}`;
        const children = links(entryHtml, entryUrl, prefix).slice(0, 8);
        let verified = 0;
        for (const child of children) {
          const c = await probe(child, exam);
          if (c) verified++;
          if (verified >= (exam === 'FTNA' ? 2 : 1)) break;
        }
        if (verified < (exam === 'FTNA' ? 2 : 1)) {
          const now = Date.now();
          if (now - (lastReject.get(exam) || 0) > 120_000) {
            lastReject.set(exam, now);
            log(`${exam} candidate has no 2026 child result pages yet — waiting`);
          }
          continue;
        }
        running.add(exam);
        log(`DETECTED LIVE ${exam} at ${entryUrl} (${entryBuf.length} bytes)`);
        await ntfy(`NECTA 2026 ${exam} LIVE DETECTED at ${entryUrl} — mirroring now`);
        void mirrorAndPublish(exam, entryUrl, entryHtml, entryBuf)
          .then((ok) => { if (ok) done.add(exam); else running.delete(exam); })
          .catch((e) => { running.delete(exam); log(`${exam} FAILED: ${String(e)}`); void ntfy(`2026 ${exam} MIRROR ERROR: ${String(e).slice(0, 180)}`); });
        break;
      }
    }
    if (done.size < 2) await new Promise((r) => setTimeout(r, POLL_MS));
  }
  log('Both 2026 results mirrored and published.');
  await prisma.$disconnect();
  process.exit(0);
}

main().catch((e) => { console.error(e); ntfy(`WATCHER ERROR: ${String(e).slice(0, 200)}`).finally(() => process.exit(1)); });
