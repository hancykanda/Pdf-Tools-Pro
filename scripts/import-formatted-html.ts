/** Import formatted HTML into Resource.contentHtml by wazaelimu post id. */
import { promises as fs } from 'node:fs';
import { prisma } from '../src/lib/prisma';

async function main() {
  const htmlMap = JSON.parse(await fs.readFile('/tmp/opencode/waza_formatted_html.json', 'utf8')) as Record<string, string>;
  let updated = 0;
  for (const [pid, html] of Object.entries(htmlMap)) {
    const resource = await prisma.resource.findFirst({ where: { sourceUrl: `wazaelimu:${pid}` }, select: { id: true } });
    if (!resource) continue;
    await prisma.resource.update({ where: { id: resource.id }, data: { contentHtml: html.slice(0, 16_000_000) } });
    updated++;
    if (updated % 100 === 0) console.log(`Updated ${updated}…`);
  }
  console.log(`DONE: formatted HTML imported for ${updated} resources`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
