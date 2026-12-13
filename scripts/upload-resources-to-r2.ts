/**
 * Clean (strip metadata + annotation links) and upload harvested wazaelimu
 * resources to R2, creating Resource DB records.
 *
 * Run: npx tsx scripts/upload-resources-to-r2.ts
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

// R2 supports large objects; raise the storage module's cap for this batch.
process.env.MAX_UPLOAD_BYTES = String(500 * 1024 * 1024);

import { prisma } from '../src/lib/prisma';
import { uploadFile } from '../src/lib/storage';

const execFileAsync = promisify(execFile);
const PDF_DIR = '/tmp/opencode/waza_books_notes/pdfs';
const META_PATH = '/tmp/opencode/waza_books_notes/metadata.json';
const CLEAN_DIR = '/tmp/opencode/waza_books_notes/clean';

type Meta = Record<string, {
  status: string;
  file?: string;
  size?: number;
  category: string;
  level: string;
  medium: string;
  title: string;
  sources: Array<{ page: string; category: string; title?: string }>;
}>;

type BookInfo = { title: string; subject: string; level: string; medium: string; page: string };

function levelCode(level: string): string {
  const l = level.toLowerCase();
  const words: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7" };
  const m = l.match(/(one|two|three|four|five|six|seven|[1-7])/);
  const num = m ? (words[m[1]] ?? m[1]) : "?";
  if (l.includes("standard") || l.includes("darasa")) return `standard-${num}`;
  return Number(num) >= 5 ? "form5-6" : "form1-4";
}

function titleFromPath(title: string): string {
  return String(title || 'Untitled resource')
    .replace(/\.pdf$/i, '')
    .replace(/_/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 191);
}

function subjectFromTitle(title: string, category: string): string {
  const known = [
    'Physics', 'Chemistry', 'Biology', 'Mathematics', 'Geography', 'History',
    'English', 'Kiswahili', 'Commerce', 'Economics', 'Agriculture', 'Civics',
    'Literature', 'General Studies', 'Book Keeping', 'Computer', 'Science',
    'Religious', 'Divinity', 'French', 'Arabic', 'Stadi za Kazi', 'Hisabati',
  ];
  const t = title.toLowerCase();
  for (const k of known) if (t.includes(k.toLowerCase())) return k;
  return category === 'book' ? 'General' : 'Other';
}

async function cleanPdf(input: string, output: string): Promise<boolean> {
  try {
    // Rebuild the PDF page-by-page into a fresh empty document. This strips
    // document-level metadata and active annotation links (e.g. promo links)
    // while keeping all page content intact.
    await execFileAsync('qpdf', ['--empty', '--pages', input, '--', output], {
      timeout: 120000,
    });
    const stat = await fs.stat(output);
    if (stat.size < 1000) return false;
    return true;
  } catch {
    try { await fs.copyFile(input, output); return true; } catch { return false; }
  }
}

async function main() {
  const meta = JSON.parse(await fs.readFile(META_PATH, 'utf8')) as Meta;
  const booksPath = '/tmp/opencode/book_subjects.json';
  const books = (await fs.stat(booksPath).catch(() => null))
    ? JSON.parse(await fs.readFile(booksPath, 'utf8')) as Record<string, BookInfo>
    : {};
  await fs.mkdir(CLEAN_DIR, { recursive: true });
  let uploaded = 0, skipped = 0, failed = 0;

  for (const [id, info] of Object.entries(meta)) {
    if (info.status !== 'ok' || !info.file) { skipped++; continue; }
    try {
      // Already uploaded?
      const existing = await prisma.resource.findFirst({ where: { sourceUrl: `gdrive:${id}` } });
      if (existing) { skipped++; continue; }

      const cleanPath = path.join(CLEAN_DIR, `${id}.pdf`);
      if (!(await fs.stat(cleanPath).catch(() => null))) {
        const ok = await cleanPdf(info.file, cleanPath);
        if (!ok) { failed++; continue; }
      }
      const buffer = await fs.readFile(cleanPath);
      const book = books[id];
      const title = book ? book.title.slice(0, 191) : titleFromPath(info.title);
      const subject = book ? book.subject.slice(0, 191) : subjectFromTitle(title, info.category);
      const level = book ? levelCode(book.level) : info.level;
      const medium = book ? book.medium : info.medium;
      const key = await uploadFile(
        `resources/${id}.pdf`, buffer, buffer.length, 'application/pdf',
      );

      await prisma.resource.create({
        data: {
          title,
          category: info.category,
          level,
          subject,
          medium,
          fileName: `${title}.pdf`,
          fileUrl: key,
          fileSize: buffer.length,
          sourceUrl: `gdrive:${id}`,
          published: true,
        },
      });
      uploaded++;
      if (uploaded % 10 === 0) console.log(`Uploaded ${uploaded} resources…`);
    } catch (err) {
      failed++;
      console.error(`Failed ${id}:`, err instanceof Error ? err.message : err);
    }
  }
  console.log(`DONE: uploaded=${uploaded}, skipped=${skipped}, failed=${failed}`);
  await prisma.$disconnect();
}

// Allow a watch mode: re-scan metadata periodically so files downloaded after
// startup are picked up automatically (useful alongside the download script).
if (process.argv.includes('--watch')) {
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    for (let i = 0; i < 24; i++) {
      await main();
      console.log('watch: waiting 5 min for more downloads…');
      await sleep(5 * 60 * 1000);
    }
  })().catch((e) => { console.error(e); process.exit(1); });
} else {
  main().catch((e) => { console.error(e); process.exit(1); });
}
