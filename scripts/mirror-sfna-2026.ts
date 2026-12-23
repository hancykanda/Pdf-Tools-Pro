/** One-shot fast mirror + R2 upload + DB relink for NECTA 2026 SFNA. */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { PrismaClient } from '@prisma/client';

async function loadEnv() {
  const envText = await fs.readFile(path.resolve(process.cwd(), '.env'), 'utf8').catch(() => '');
  for (const line of envText.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const ENTRY = 'https://matokeo.necta.go.tz/results/2026/sfna/results/index.htm';
const DIR = 'SFNA2026', SUB = 'results';
const LOCAL = path.resolve(process.cwd(), 'public', 'exam-results');
const OUT = path.join(LOCAL, DIR, SUB);
const s3 = new S3Client({
  region: process.env.S3_REGION || 'auto', endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID || '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '' },
});
const prisma = new PrismaClient();
const prefix = `${new URL(ENTRY).origin}${new URL(ENTRY).pathname.slice(0, new URL(ENTRY).pathname.lastIndexOf('/') + 1)}`;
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
      const u = new URL(raw, from);
      let s = u.toString().split('#')[0];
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
      } catch { await new Promise((r) => setTimeout(r, 500 * (i + 1))); }
    }
    if (ok) uploaded++; else failed++;
    if ((uploaded + failed) % 1000 === 0) console.log(`SFNA2026 uploaded ${uploaded}/${keys.size}`);
  }
}

async function main() {
  await loadEnv();
  const started = Date.now();
  await fs.mkdir(OUT, { recursive: true });
  const r = await fetch(ENTRY, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  await store(ENTRY, Buffer.from(await r.arrayBuffer()));
  console.log('SFNA2026 entry links queued:', queue.length);
  await Promise.all([
    ...Array.from({ length: 28 }, async () => {
      while (queue.length) {
        const u = queue.shift();
        if (!u) break;
        try {
          const res = await fetch(u, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0' } });
          if (res.ok) await store(u, Buffer.from(await res.arrayBuffer()));
        } catch { /* ignore */ }
        if (done % 2000 === 0) console.log(`SFNA2026 downloaded ${done}, queue ${queue.length}`);
      }
    }),
    ...Array.from({ length: 28 }, () => uploader()),
  ]);
  await Promise.all(Array.from({ length: 28 }, () => uploader()));
  const root = path.join(LOCAL, DIR);
  for (const f of await fs.readdir(OUT)) {
    try { await fs.link(path.join(OUT, f), path.join(root, f)); } catch { /* exists */ }
  }
  await prisma.examResultArchive.upsert({
    where: { dir: DIR },
    create: {
      dir: DIR, exam: 'SFNA', year: 2026, entry: `${SUB}/index.htm`,
      r2BaseUrl: `https://cdn.zevpdf.com/exam-results/${DIR}/`,
      sourceUrl: ENTRY, origin: 'NECTA', fileCount: keys.size,
    },
    update: { entry: `${SUB}/index.htm`, sourceUrl: ENTRY, fileCount: keys.size },
  });
  console.log(`SFNA2026 DONE ${done} files, ${uploaded} uploaded, ${failed} failed in ${Math.round((Date.now() - started) / 1000)}s`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
