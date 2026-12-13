/**
 * Replace generic TIE book titles/subjects/levels/mediums in the Resource DB
 * with the real subject names harvested from wazaelimu book tables.
 */
import { promises as fs } from 'node:fs';
import { prisma } from '../src/lib/prisma';

type BookInfo = { title: string; subject: string; level: string; medium: string; page: string };

function levelCode(level: string): string {
  const l = level.toLowerCase();
  const words: Record<string, string> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7" };
  const m = l.match(/(one|two|three|four|five|six|seven|[1-7])/);
  const num = m ? (words[m[1]] ?? m[1]) : "?";
  if (l.includes("standard") || l.includes("darasa")) return `standard-${num}`;
  return Number(num) >= 5 ? "form5-6" : "form1-4";
}

async function main() {
  const books = JSON.parse(await fs.readFile('/tmp/opencode/book_subjects.json', 'utf8')) as Record<string, BookInfo>;
  let updated = 0;
  for (const [id, info] of Object.entries(books)) {
    const resource = await prisma.resource.findFirst({ where: { sourceUrl: `gdrive:${id}` } });
    if (!resource) continue;
    const title = info.title.slice(0, 191);
    if (resource.title === title && resource.subject === info.subject) continue;
    await prisma.resource.update({
      where: { id: resource.id },
      data: {
        title,
        subject: info.subject.slice(0, 191),
        level: levelCode(info.level),
        medium: info.medium,
      },
    });
    updated++;
  }
  console.log(`Updated ${updated} book titles/subjects`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
