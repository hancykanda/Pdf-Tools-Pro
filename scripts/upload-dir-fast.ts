/** Fast parallel R2 upload for one already-mirrored exam dir + DB relink. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { PrismaClient } from '@prisma/client';

async function loadEnv() {
  const text = await fs.readFile(path.resolve(process.cwd(), '.env'), 'utf8').catch(() => '');
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/i);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
const DIR = process.argv[2] || 'FTNA2026';
const CONC = 300;
const s3 = new S3Client({
  region: process.env.S3_REGION || 'auto', endpoint: process.env.S3_ENDPOINT,
  forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
  credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID || '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '' },
});
const prisma = new PrismaClient();
let done = 0, failed = 0;

async function collect(d: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await fs.readdir(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) out.push(...await collect(p));
    else if (p.endsWith('.gz')) out.push(p);
  }
  return out;
}

async function main() {
  await loadEnv();
  const base = path.join(process.cwd(), 'public', 'exam-results', DIR);
  const files = await collect(base);
  console.log(`${DIR} local .gz files: ${files.length}`);
  const started = Date.now();
  let cursor = 0;
  await Promise.all(Array.from({ length: CONC }, async () => {
    while (cursor < files.length) {
      const p = files[cursor++];
      const key = 'exam-results/' + path.relative(path.join(process.cwd(), 'public', 'exam-results'), p).replace(/\\/g, '/').replace(/\.gz$/i, '');
      let ok = false;
      for (let i = 0; i < 3 && !ok; i++) {
        try {
          await s3.send(new PutObjectCommand({
            Bucket: process.env.S3_BUCKET, Key: key, Body: await fs.readFile(p),
            ContentType: 'text/html; charset=utf-8', ContentEncoding: 'gzip',
            CacheControl: 'public, max-age=3600',
          }));
          ok = true;
        } catch { await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
      }
      if (ok) done++; else failed++;
      if (done % 1000 === 0) console.log(`${DIR} uploaded ${done}/${files.length}`);
    }
  }));
  const exam = DIR.replace(/20\d\d$/, '');
  const year = Number(DIR.match(/20\d\d$/)![0]);
  await prisma.examResultArchive.upsert({
    where: { dir: DIR },
    create: {
      dir: DIR, exam, year, entry: 'results/index.htm',
      r2BaseUrl: `https://cdn.zevpdf.com/exam-results/${DIR}/`,
      sourceUrl: `https://matokeo.necta.go.tz/results/${year}/${exam.toLowerCase()}/results/index.htm`,
      origin: 'NECTA', fileCount: files.length,
    },
    update: { fileCount: files.length, entry: 'results/index.htm' },
  });
  console.log(`${DIR} DONE ${done} uploaded, ${failed} failed in ${Math.round((Date.now() - started) / 1000)}s`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
