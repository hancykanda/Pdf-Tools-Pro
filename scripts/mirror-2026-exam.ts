/** Ultra-fast verbatim mirror + R2 upload + DB relink for a 2026 NECTA exam.
 *  Usage: npx tsx scripts/mirror-2026-exam.ts <EXAM> <ENTRY_URL> <SUB> [DL_CONC] [UP_CONC]
 *  Example: ... FTNA2026 https://matokeo.necta.go.tz/results/2026/ftna/results/index.htm results 250 250
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { PrismaClient } from '@prisma/client';

async function loadEnv() {
  const text = await fs.readFile(path.resolve(process.cwd(), '.env'), 'utf8').catch(() => '');
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const [DIR, ENTRY, SUB = 'results', dlArg = '250', upArg = '250'] = process.argv.slice(2);
if (!DIR || !ENTRY) throw new Error('Usage: mirror-2026-exam.ts <DIR> <ENTRY_URL> [SUB] [DL_CONC] [UP_CONC]');
const DL = Number(dlArg), UP = Number(upArg);
const EXAM = DIR.replace(/20\d\d$/, ''), YEAR = Number(DIR.match(/20\d\d$/)![0]);
const LOCAL = path.resolve(process.cwd(), 'public', 'exam-results');
const OUT = path.join(LOCAL, DIR, SUB);
const s3 = new S3Client({
  region: process.env.S3_REGION || 'auto', endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID || '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '' },
});
const prisma = new PrismaClient();
const u = new URL(ENTRY);
const prefix = `${u.origin}${u.pathname.slice(0, u.pathname.lastIndexOf('/') + 1)}`;
const seen = new Set<string>([ENTRY]);
const queue: string[] = [];
const uploads: { key: string; buf: Buffer }[] = [];
const keys = new Set<string>();
let done = 0, uploaded = 0, failed = 0;

function links(html: string, from: string): string[] {
  const out: string[] = [];
  const re = /href\s*=\s*["']?([^"'\s>]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const raw = m[1].trim().replace(/\\/g, '/');
    if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || /^\/(css|js|wp-|images)/i.test(raw)) continue;
    try {
      const a = new URL(raw, from);
      let s = a.toString().split('#')[0];
      if (s.startsWith('http://')) s = 'https://' + s.slice('http://'.length);
      if (s.startsWith(prefix) && /\.(htm|html)$/i.test(s)) out.push(s);
    } catch { /* ignore */ }
  }
  return out;
}

async function store(url: string, buf: Buffer) {
  const rel = url.slice(prefix.length).replace(/\\/g, '/');
  if (!rel || rel.includes('..')) return;
  const dest = path.join(OUT, rel + '.gz');
  try { await fs.access(dest); } catch {
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, zlib.gzipSync(buf, { level: 6 }));
  }
  done++;
  const key = `exam-results/${DIR}/${SUB}/${rel}`;
  if (!keys.has(key)) { keys.add(key); uploads.push({ key, buf }); }
  const text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
  for (const next of links(text, url)) if (!seen.has(next)) { seen.add(next); queue.push(next); }
}

async function uploader() {
  while (uploads.length) {
    const it = uploads.shift();
    if (!it) break;
    let ok = false;
    for (let i = 0; i < 3 && !ok; i++) {
      try {
        await s3.send(new PutObjectCommand({
          Bucket: process.env.S3_BUCKET, Key: it.key, Body: it.buf,
          ContentType: 'text/html; charset=utf-8', ContentEncoding: 'gzip',
          CacheControl: 'public, max-age=3600',
        }));
        ok = true;
      } catch { await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
    }
    if (ok) uploaded++; else failed++;
    if ((uploaded + failed) % 1000 === 0) console.log(`${DIR} uploaded ${uploaded}/${keys.size}`);
  }
}

async function main() {
  await loadEnv();
  const started = Date.now();
  await fs.mkdir(OUT, { recursive: true });
  const r = await fetch(ENTRY, { headers: { 'User-Agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`entry ${r.status}`);
  await store(ENTRY, Buffer.from(await r.arrayBuffer()));
  console.log(`${DIR} entry queued ${queue.length} links`);
  await Promise.all([
    ...Array.from({ length: DL }, async () => {
      while (queue.length) {
        const url = queue.shift();
        if (!url) break;
        try {
          const res = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0' } });
          if (res.ok) await store(url, Buffer.from(await res.arrayBuffer()));
        } catch { /* ignore */ }
        if (done % 1000 === 0) console.log(`${DIR} downloaded ${done}, queue ${queue.length}`);
      }
    }),
    ...Array.from({ length: UP }, () => uploader()),
  ]);
  await Promise.all(Array.from({ length: UP }, () => uploader()));
  const root = path.join(LOCAL, DIR);
  for (const f of await fs.readdir(OUT)) {
    try { await fs.link(path.join(OUT, f), path.join(root, f)); } catch { /* exists */ }
  }
  await prisma.examResultArchive.upsert({
    where: { dir: DIR },
    create: {
      dir: DIR, exam: EXAM, year: YEAR, entry: `${SUB}/index.htm`,
      r2BaseUrl: `https://cdn.zevpdf.com/exam-results/${DIR}/`,
      sourceUrl: ENTRY, origin: 'NECTA', fileCount: keys.size,
    },
    update: { entry: `${SUB}/index.htm`, sourceUrl: ENTRY, fileCount: keys.size },
  });
  console.log(`${DIR} DONE ${done} pages, ${uploaded} uploaded, ${failed} failed in ${Math.round((Date.now() - started) / 1000)}s`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
