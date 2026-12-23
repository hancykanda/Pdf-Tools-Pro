/**
 * Upload all mirrored NECTA result HTM files (stored verbatim as .htm.gz) to
 * Cloudflare R2 with Content-Encoding: gzip, and relink the archive in DB.
 *
 * Object key drops the .gz suffix (e.g. exam-results/SFNA2025/results/ps0101001.htm)
 * so all original relative links inside the HTML resolve identically on R2.
 *
 * Usage: npx tsx scripts/upload-results-to-r2.ts [--force]
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  S3Client, PutObjectCommand, ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import { PrismaClient } from '@prisma/client';

const ROOT = process.cwd();
const LOCAL = path.join(ROOT, 'public', 'exam-results');
const FORCE = process.argv.includes('--force');
const CONCURRENCY = 30;
const R2_BASE = process.env.S3_PUBLIC_BASE_URL || '';
if (!R2_BASE) throw new Error('S3_PUBLIC_BASE_URL missing');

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

// Entry filenames and authoritative source URLs for every 2020-2026 archive dir.
const MANIFEST: Record<string, { exam: string; year: number; entry: string; sourceUrl: string; origin: 'NECTA' | 'Maktaba' }> = {
  SFNA2025: { exam: 'SFNA', year: 2025, entry: 'sfna.htm', sourceUrl: 'https://onlinesys.necta.go.tz/results/2025/sfna/sfna.htm', origin: 'NECTA' },
  SFNA2024: { exam: 'SFNA', year: 2024, entry: 'sfna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/SFNA2024/sfna.htm', origin: 'Maktaba' },
  SFNA2023: { exam: 'SFNA', year: 2023, entry: 'sfna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/SFNA2023/sfna.htm', origin: 'Maktaba' },
  SFNA2022: { exam: 'SFNA', year: 2022, entry: 'sfna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/SFNA2022/sfna.htm', origin: 'Maktaba' },
  SFNA2021: { exam: 'SFNA', year: 2021, entry: 'sfna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/SFNA2021/sfna.htm', origin: 'Maktaba' },
  SFNA2020: { exam: 'SFNA', year: 2020, entry: 'sfna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/SFNA2020/sfna.htm', origin: 'Maktaba' },
  PSLE2026: { exam: 'PSLE', year: 2026, entry: 'psle.htm', sourceUrl: 'https://matokeo.necta.go.tz/results/2026/psle/psle.htm', origin: 'NECTA' },
  PSLE2025: { exam: 'PSLE', year: 2025, entry: 'psle.htm', sourceUrl: 'https://onlinesys.necta.go.tz/results/2025/psle/psle.htm', origin: 'NECTA' },
  PSLE2024: { exam: 'PSLE', year: 2024, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/PSLE2024/index.htm', origin: 'Maktaba' },
  PSLE2023: { exam: 'PSLE', year: 2023, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/PSLE2023/index.htm', origin: 'Maktaba' },
  PSLE2022: { exam: 'PSLE', year: 2022, entry: 'psle.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/PSLE2022/psle.htm', origin: 'Maktaba' },
  PSLE2021: { exam: 'PSLE', year: 2021, entry: 'psle.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/PSLE2021/psle.htm', origin: 'Maktaba' },
  PSLE2020: { exam: 'PSLE', year: 2020, entry: 'psle.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/PSLE2020/psle.htm', origin: 'Maktaba' },
  FTNA2025: { exam: 'FTNA', year: 2025, entry: 'ftna.htm', sourceUrl: 'https://onlinesys.necta.go.tz/results/2025/ftna/ftna.htm', origin: 'NECTA' },
  FTNA2024: { exam: 'FTNA', year: 2024, entry: 'ftna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/FTNA2024/ftna.htm', origin: 'Maktaba' },
  FTNA2023: { exam: 'FTNA', year: 2023, entry: 'ftna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/FTNA2023/ftna.htm', origin: 'Maktaba' },
  FTNA2022: { exam: 'FTNA', year: 2022, entry: 'ftna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/FTNA2022/ftna.htm', origin: 'Maktaba' },
  FTNA2021: { exam: 'FTNA', year: 2021, entry: 'ftna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/FTNA2021/ftna.htm', origin: 'Maktaba' },
  FTNA2020: { exam: 'FTNA', year: 2020, entry: 'ftna.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/FTNA2020/ftna.htm', origin: 'Maktaba' },
  QT2023: { exam: 'QT', year: 2023, entry: 'qt2023.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/QT2023/qt2023.htm', origin: 'Maktaba' },
  QT2022: { exam: 'QT', year: 2022, entry: 'qt2022.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/QT2022/qt2022.htm', origin: 'Maktaba' },
  QT2021: { exam: 'QT', year: 2021, entry: 'qt2021.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/QT2021/qt2021.htm', origin: 'Maktaba' },
  QT2020: { exam: 'QT', year: 2020, entry: 'qt2020.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/QT2020/qt2020.htm', origin: 'Maktaba' },
  CSEE2025: { exam: 'CSEE', year: 2025, entry: 'index.htm', sourceUrl: 'https://onlinesys.necta.go.tz/results/2025/csee/index.htm', origin: 'NECTA' },
  CSEE2023: { exam: 'CSEE', year: 2023, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/CSEE2023/index.htm', origin: 'Maktaba' },
  CSEE2022: { exam: 'CSEE', year: 2022, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/CSEE2022/index.htm', origin: 'Maktaba' },
  CSEE2021: { exam: 'CSEE', year: 2021, entry: 'csee.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/CSEE2021/csee.htm', origin: 'Maktaba' },
  CSEE2020: { exam: 'CSEE', year: 2020, entry: 'csee.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/CSEE2020/csee.htm', origin: 'Maktaba' },
  ACSEE2026: { exam: 'ACSEE', year: 2026, entry: 'index.htm', sourceUrl: 'https://onlinesys.necta.go.tz/results/2026/acsee/index.htm', origin: 'NECTA' },
  ACSEE2025: { exam: 'ACSEE', year: 2025, entry: 'index.htm', sourceUrl: 'https://onlinesys.necta.go.tz/results/2025/acsee/index.htm', origin: 'NECTA' },
  ACSEE2024: { exam: 'ACSEE', year: 2024, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/ACSEE2024/index.htm', origin: 'Maktaba' },
  ACSEE2023: { exam: 'ACSEE', year: 2023, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/ACSEE2023/index.htm', origin: 'Maktaba' },
  ACSEE2022: { exam: 'ACSEE', year: 2022, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/ACSEE2022/index.htm', origin: 'Maktaba' },
  ACSEE2021: { exam: 'ACSEE', year: 2021, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/ACSEE2021/index.htm', origin: 'Maktaba' },
  ACSEE2020: { exam: 'ACSEE', year: 2020, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/ACSEE2020/index.htm', origin: 'Maktaba' },
  DSEE2026: { exam: 'DSEE', year: 2026, entry: 'index.htm', sourceUrl: 'https://onlinesys.necta.go.tz/results/2026/dsee/index.htm', origin: 'NECTA' },
  DSEE2025: { exam: 'DSEE', year: 2025, entry: 'index.htm', sourceUrl: 'https://onlinesys.necta.go.tz/results/2025/dsee/index.htm', origin: 'NECTA' },
  DSEE2024: { exam: 'DSEE', year: 2024, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/DSEE2024/index.htm', origin: 'Maktaba' },
  DSEE2023: { exam: 'DSEE', year: 2023, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/DSEE2023/index.htm', origin: 'Maktaba' },
  DSEE2022: { exam: 'DSEE', year: 2022, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/DSEE2022/index.htm', origin: 'Maktaba' },
  DSEE2021: { exam: 'DSEE', year: 2021, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/DSEE2021/index.htm', origin: 'Maktaba' },
  DSEE2020: { exam: 'DSEE', year: 2020, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/DSEE2020/index.htm', origin: 'Maktaba' },
  DTE2020: { exam: 'DTE', year: 2020, entry: 'index.htm', sourceUrl: 'https://maktaba.tetea.org/exam-results/DTE/2020/index.htm', origin: 'Maktaba' },
};

async function collect(dir: string): Promise<string[]> {
  const out: string[] = [];
  for (const e of await fs.readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...await collect(p));
    else if (/\.(gz|jpg|jpeg|png|css|js)$/i.test(e.name)) out.push(p);
  }
  return out;
}

let uploaded = 0;
let skipped = 0;
let failed = 0;
const existing = new Set<string>();

async function worker(files: string[]) {
  while (files.length) {
    const p = files.pop()!;
    const rel = path.relative(LOCAL, p).replace(/\\/g, '/');
    const key = `exam-results/${rel.replace(/\.gz$/i, '')}`;
    if (!FORCE && existing.has(key)) { skipped++; continue; }
    const isGzip = p.endsWith('.gz');
    const type = /\.jpg$/i.test(p) ? 'image/jpeg'
      : /\.png$/i.test(p) ? 'image/png'
      : /\.css$/i.test(p) ? 'text/css'
      : /\.js$/i.test(p) ? 'application/javascript'
      : 'text/html; charset=utf-8';
    const body = await fs.readFile(p);
    let ok = false;
    for (let attempt = 0; attempt < 3 && !ok; attempt++) {
      try {
        await s3.send(new PutObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: key,
          Body: body,
          ContentType: type,
          ...(isGzip ? { ContentEncoding: 'gzip' } : {}),
          CacheControl: 'public, max-age=3600',
        }));
        ok = true;
      } catch (e: unknown) {
        if (attempt === 2) { failed++; console.log('[r2] FAILED', key, String(e).slice(0, 120)); }
        else await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
      }
    }
    if (ok) uploaded++;
    if ((uploaded + skipped) % 2000 === 0) console.log('[r2] uploaded', uploaded, 'skipped', skipped, 'failed', failed);
  }
}

async function main() {
  const all = await collect(LOCAL);
  console.log('[r2] local files:', all.length);
  // Deduplicate hardlinks (same inode) before uploading.
  const inodes = new Set<number>();
  const files: string[] = [];
  for (const p of all) {
    const st = await fs.stat(p);
    if (!inodes.has(st.ino)) { inodes.add(st.ino); files.push(p); }
  }
  console.log('[r2] unique uploads:', files.length);
  // Load already-uploaded keys so resume skips them in one listing pass.
  let token: string | undefined;
  do {
    const list = await s3.send(new ListObjectsV2Command({
      Bucket: process.env.S3_BUCKET, Prefix: 'exam-results/', ContinuationToken: token,
    }));
    for (const o of list.Contents || []) if (o.Key) existing.add(o.Key);
    token = list.IsTruncated ? list.NextContinuationToken : undefined;
  } while (token);
  console.log('[r2] already on R2:', existing.size);
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker(files)));
  console.log('[r2] DONE uploaded', uploaded, 'skipped', skipped, 'failed', failed);

  // Count files per archive dir and relink in DB
  const counts = new Map<string, number>();
  for (const p of all) {
    const rel = path.relative(LOCAL, p).replace(/\\/g, '/');
    const dir = rel.split('/')[0];
    counts.set(dir, (counts.get(dir) || 0) + 1);
  }
  for (const [dir, meta] of Object.entries(MANIFEST)) {
    const fileCount = counts.get(dir) || 0;
    if (!fileCount) continue;
    const r2BaseUrl = `${R2_BASE}/exam-results/${dir}/`;
    await prisma.examResultArchive.upsert({
      where: { dir },
      create: { dir, ...meta, r2BaseUrl, fileCount },
      update: { r2BaseUrl, fileCount, entry: meta.entry, sourceUrl: meta.sourceUrl },
    });
    console.log('[db]', dir, fileCount, r2BaseUrl);
  }
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
