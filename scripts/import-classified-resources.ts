/**
 * Import deep-classified wazaelimu notes, books and book analyses into DB.
 * Notes are stored with their full readable TEXT (format preserved) as the
 * primary study material — PDFs are supplementary links.
 * Skips past papers (already have 17,607) and news/results.
 */
import { promises as fs } from 'node:fs';
import { prisma } from '../src/lib/prisma';

type Item = {
  id: number; slug: string; title: string; link: string;
  type: string; level: string; subject: string; medium: string; subtype: string;
  categories: string[]; drive_ids: string[]; pdfs: string[];
  text: string; date: string;
};

function cleanTitle(t: string): string {
  return t.replace(/&#8211;|&#038;|&amp;|&#8217;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 191);
}

function normalizeLevel(level: string): string {
  const l = level.toLowerCase();
  const words: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7" };
  const m = l.match(/(one|two|three|four|five|six|seven|[1-7])/);
  const num = m ? (words[m[1]] ?? m[1]) : "?";
  if (l.includes("standard") || l.includes("darasa")) return `standard-${num}`;
  if (l.includes("form")) return Number(num) >= 5 ? "form5-6" : "form1-4";
  return "unknown";
}

async function main() {
  const items = JSON.parse(await fs.readFile('/tmp/opencode/waza_classified.json', 'utf8')) as Item[];
  const keep = items.filter((x) => ['note', 'book', 'book_analysis'].includes(x.type));
  console.log(`Importing ${keep.length} resources (notes/books/analyses)…`);
  let created = 0, updated = 0, skipped = 0;
  // Known local PDFs by drive id (already downloaded)
  const localPdfs = new Map<string, string>();
  for (const x of items) {
    for (const did of x.drive_ids) {
      try {
        const stat = await fs.stat(`/tmp/opencode/waza_books_notes/pdfs/${did}.pdf`);
        if (stat.size > 1000) localPdfs.set(did, did);
      } catch { /* not downloaded */ }
    }
  }

  for (const x of keep) {
    const title = cleanTitle(x.title);
    if (!title || title.length < 5) { skipped++; continue; }
    const sourceKey = `wazaelimu:${x.id}`;
    const category = x.type === 'book_analysis' ? 'book_analysis' : x.type === 'book' ? 'book' : 'note';
    const textContent = x.text.length > 200 ? x.text : null;

    // Resolve file: prefer existing uploaded R2 resource for one of its drive ids
    let fileUrl = x.link;
    let fileName = `${title}.pdf`;
    let fileSize = 0;
    for (const did of x.drive_ids) {
      const existing = await prisma.resource.findFirst({ where: { sourceUrl: `gdrive:${did}` }, select: { fileUrl: true, fileName: true, fileSize: true } });
      if (existing) { fileUrl = existing.fileUrl; fileName = existing.fileName; fileSize = existing.fileSize; break; }
    }

    const subject = (x.type === 'book_analysis' ? x.subtype : cleanTitle(x.subject)).slice(0, 191);
    // VARCHAR(191) columns: truncate safely.
    fileUrl = fileUrl.slice(0, 191);
    fileName = fileName.slice(0, 191);
    const level = normalizeLevel(x.level).slice(0, 191);
    const existing = await prisma.resource.findFirst({ where: { sourceUrl: sourceKey }, select: { id: true } });
    try {
      if (existing) {
        await prisma.resource.update({
          where: { id: existing.id },
          data: { title, category, level, subject, medium: x.medium, fileUrl, fileName, fileSize, textContent, published: true },
        });
        updated++;
      } else {
        await prisma.resource.create({
          data: { title, category, level, subject, medium: x.medium, fileName, fileUrl, fileSize, textContent, sourceUrl: sourceKey, published: true },
        });
        created++;
      }
    } catch (e) {
      skipped++;
      console.error(`Skip ${x.id}: ${e instanceof Error ? e.message.slice(0, 100) : e}`);
    }
    if ((created + updated) % 100 === 0) console.log(`Progress: created=${created} updated=${updated}`);
  }
  console.log(`DONE: created=${created}, updated=${updated}, skipped=${skipped}`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
