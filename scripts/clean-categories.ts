import { prisma } from '../src/lib/prisma';

function classify(title: string, text: string): string {
  const t = title.toLowerCase();
  const all = (title + ' ' + text.slice(0, 500)).toLowerCase();
  // exam / past paper
  if (/past paper|mtihani|necta|mock|terminal exam|pre-necta|question paper|marking scheme|majibu|maswali|series|solved|exam/i.test(t)) {
    if (!/notes|topic|analysis|uchambuzi|book/i.test(t)) return 'past_paper';
  }
  // book analysis
  if (/analysis|uchambuzi|uhakiki|play|novel|poetry|riwaya|tamthiliya|ushairi|literature/i.test(t)) return 'book_analysis';
  // books
  if (/tie book|vitabu vya tie|teachers guide|teacher's guide|vitabu teule|recommended books|book$/i.test(t)) return 'book';
  return 'note';
}

async function main() {
  const rows = await prisma.resource.findMany({ where: { category: { in: ['note','book','book_analysis'] } }, select: { id:true, title:true, textContent:true, category:true } });
  const counts: Record<string,number> = {};
  for (const r of rows) {
    const c = classify(r.title, r.textContent || '');
    counts[c] = (counts[c]||0)+1;
    if (c !== r.category) await prisma.resource.update({ where:{id:r.id}, data:{ category:c } });
  }
  console.log('reclassified:', counts);
  // delete duplicate titles within same category (keep first)
  const all = await prisma.resource.findMany({ select:{id:true,title:true,category:true} });
  const seen = new Set<string>();
  let dupes = 0;
  for (const r of all) {
    const k = r.category + '::' + r.title.toLowerCase().replace(/\s+/g,' ').trim();
    if (seen.has(k)) { await prisma.resource.delete({where:{id:r.id}}); dupes++; }
    else seen.add(k);
  }
  console.log('deleted duplicates:', dupes);
  const final = await prisma.resource.groupBy({ by:['category'], _count:true });
  console.log('final:', final.map(x=>`${x.category}:${x._count}`).join(' '));
  await prisma.$disconnect();
}
main().catch(e=>{console.error(e);process.exit(1)});
