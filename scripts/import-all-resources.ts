/**
 * Import all harvested wazaelimu educational resources into the Resource DB.
 * Reads /tmp/opencode/waza_all_resources.json (from harvest-all-resources.py).
 *
 * - Pages with Drive IDs: we attempt to use locally downloaded PDFs if present,
 *   otherwise store a record flagged as external (fileUrl = original link).
 * - Pages with inline text: store textContent so they're readable in-browser.
 * - Each page type gets its own Resource.category for dedicated pages.
 */
import { promises as fs } from 'node:fs';
import { prisma } from '../src/lib/prisma';

type Harvested = {
  id: number; slug: string; title: string; link: string;
  type: string; level: string; subject: string; medium: string;
  categories: string[]; drive_ids: string[]; pdfs: string[];
  text: string; date: string;
};

function cleanTitle(t: string): string {
  return t.replace(/&#8211;|&#038;|&amp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 191);
}

function detectSubtype(h: Harvested): string {
  const t = (h.title + ' ' + h.categories.join(' ') + ' ' + h.text.slice(0, 300)).toLowerCase();
  if (t.includes('poetry') || t.includes('ushairi') || t.includes('poem')) return 'Poetry';
  if (t.includes('novel') || t.includes('riwaya')) return 'Novel';
  if (t.includes('play') || t.includes('tamthiliya') || t.includes('drama')) return 'Play';
  return h.subject;
}

async function main() {
  const data = JSON.parse(await fs.readFile('/tmp/opencode/waza_all_resources.json', 'utf8')) as Harvested[];
  console.log(`Importing ${data.length} harvested resources…`);
  let created = 0, updated = 0, skipped = 0;

  for (const h of data) {
    const title = cleanTitle(h.title);
    if (!title) { skipped++; continue; }
    const sourceKey = `wazaelimu:${h.id}`;
    const isAnalysis = h.type === 'book_analysis';
    const category = h.type === 'book_analysis' ? 'book_analysis' : h.type === 'book' ? 'book' : h.type === 'note' ? 'note' : h.type === 'reading' ? 'reading' : 'note';
    const subject = isAnalysis ? detectSubtype(h) : h.subject;
    const textContent = h.text.length > 200 ? h.text : null;

    // Determine fileUrl: prefer a local downloaded PDF matching a drive id, else external link.
    let fileUrl = h.link;
    let fileName = `${title}.pdf`;
    let fileSize = 0;
    for (const did of h.drive_ids) {
      const local = `/tmp/opencode/waza_books_notes/pdfs/${did}.pdf`;
      try {
        const stat = await fs.stat(local);
        if (stat.size > 1000) {
          // if it was uploaded as a resource record, reference its key
          const existing = await prisma.resource.findFirst({ where: { sourceUrl: `gdrive:${did}` } });
          if (existing) { fileUrl = existing.fileUrl; fileName = existing.fileName; fileSize = existing.fileSize; }
          break;
        }
      } catch { /* not downloaded */ }
    }
    const external = fileUrl === h.link;

    const existing = await prisma.resource.findFirst({ where: { sourceUrl: sourceKey } });
    if (existing) {
      await prisma.resource.update({
        where: { id: existing.id },
        data: { title, category, level: h.level, subject, medium: h.medium, fileUrl, fileName, fileSize, textContent, published: true },
      });
      updated++;
    } else {
      await prisma.resource.create({
        data: { title, category, level: h.level, subject, medium: h.medium, fileName, fileUrl, fileSize, textContent, sourceUrl: sourceKey, published: true },
      });
      created++;
    }
    if ((created + updated) % 50 === 0) console.log(`Progress: created=${created} updated=${updated}`);
  }
  console.log(`DONE: created=${created}, updated=${updated}, skipped=${skipped}`);
  console.log('Note: items with fileUrl=wazaelimu link are external-only (Google Drive blocked or no PDF).');
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
