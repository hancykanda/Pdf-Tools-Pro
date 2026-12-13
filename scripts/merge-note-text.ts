/**
 * Merge scraped wazaelimu inline text into Resource.textContent.
 * Matches resources to scraped pages by normalized title.
 */
import { promises as fs } from 'node:fs';
import { prisma } from '../src/lib/prisma';

const TEXT_PATH = '/tmp/opencode/waza_note_text.json';

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

async function main() {
  const texts = JSON.parse(await fs.readFile(TEXT_PATH, 'utf8')) as Record<string, string>;
  const pages = Object.entries(texts).map(([url, text]) => ({
    key: normalize(decodeURIComponent(url.split('/').filter(Boolean).pop() || '')),
    text,
  }));
  const resources = await prisma.resource.findMany({
    where: { textContent: null }, select: { id: true, title: true },
  });
  let merged = 0;
  for (const r of resources) {
    const key = normalize(r.title);
    const match = pages.find((p) => p.key.includes(key.slice(0, 40)) || key.includes(p.key.slice(0, 40)));
    if (match) {
      await prisma.resource.update({ where: { id: r.id }, data: { textContent: match.text } });
      merged++;
    }
  }
  console.log(`Merged text into ${merged} of ${resources.length} resources`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
