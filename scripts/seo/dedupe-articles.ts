/**
 * Consolidate near-duplicate NECTA results posts (conservative).
 *
 * Two PUBLISHED SeoArticles are duplicates only when their normalized
 * title+keyword token sets overlap heavily (Jaccard >= 0.5) AND share the
 * same exam+year. Each duplicate cluster keeps the longest/most complete
 * article; the rest are RETIRED (status='RETIRED', reversible — the learn
 * page 301-redirects them to the cluster canonical).
 *
 * Usage: npx tsx scripts/seo/dedupe-articles.ts [--apply]
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const KEEP_SLUGS = new Set([
  'shule-10-bora-sfna-2026-darasa-la-nne',
  'top-10-schools-ftna-2026-form-two',
]);
const STOP = new Set(['ya','wa','kwa','na','the','for','how','jinsi','kuangalia','matokeo','results','NECTA'.toLowerCase(),'guide','mwongozo','complete','full','2026','2025','2024','2023','2027','time','leo','today']);
const tokens = (s: string) => new Set(
  s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)),
);
function examYear(t: string): string {
  const exam = /kidato cha pili|ftna|form two/.test(t) ? 'FTNA'
    : /kidato cha nne|csee|form four/.test(t) ? 'CSEE'
    : /kidato cha sita|acsee|form six/.test(t) ? 'ACSEE'
    : /darasa la saba|psle|standard seven/.test(t) ? 'PSLE'
    : /darasa la nne|sfna|standard four/.test(t) ? 'SFNA' : 'GEN';
  const year = (t.match(/\b(202\d)\b/) || [])[1] || 'ANY';
  return `${exam}|${year}`;
}

async function main() {
  const arts = await prisma.seoArticle.findMany({
    where: { status: 'PUBLISHED' },
    select: { id: true, slug: true, title: true, primaryKeyword: true, wordCount: true, publishedAt: true },
  }).then((rows) => rows.filter((a) => !KEEP_SLUGS.has(a.slug) && /(matokeo|results|sfna|ftna|psle|csee|acsee)/i.test(`${a.title} ${a.primaryKeyword}`)));

  const parent = arts.map((_, i) => i);
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const union = (a: number, b: number) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[rb] = ra; };
  const sets = arts.map((a) => tokens(`${a.title} ${a.primaryKeyword} ${a.slug.replace(/-/g, ' ')}`));
  const buckets = new Map<string, number[]>();
  arts.forEach((a, i) => {
    const k = examYear(`${a.title} ${a.primaryKeyword}`);
    buckets.set(k, [...(buckets.get(k) || []), i]);
  });
  for (const idxs of buckets.values()) {
    for (let i = 0; i < idxs.length; i++) {
      for (let j = i + 1; j < idxs.length; j++) {
        const A = sets[idxs[i]], B = sets[idxs[j]];
        let inter = 0;
        for (const w of A) if (B.has(w)) inter++;
        const jac = inter / Math.max(1, A.size + B.size - inter);
        if (jac < 0.6) continue;
        // Slug guard: prevents merging different named schools/topics that share generic words.
        const SA = new Set(arts[idxs[i]].slug.split('-')), SB = new Set(arts[idxs[j]].slug.split('-'));
        let si = 0; for (const w of SA) if (SB.has(w)) si++;
        const slugJac = si / Math.max(1, SA.size + SB.size - si);
        if (slugJac >= 0.35) union(idxs[i], idxs[j]);
      }
    }
  }
  const clusters = new Map<number, number[]>();
  arts.forEach((_, i) => { const r = find(i); clusters.set(r, [...(clusters.get(r) || []), i]); });

  let retired = 0;
  const dupClusters = [...clusters.values()].filter((c) => c.length > 1).sort((a, b) => b.length - a.length);
  for (const idxs of dupClusters) {
    const ranked = idxs.map((i) => arts[i]).sort((a, b) => b.wordCount - a.wordCount || +new Date(b.publishedAt) - +new Date(a.publishedAt));
    const [best, ...dupes] = ranked;
    console.log(`[cluster x${idxs.length}] KEEP ${best.slug} (${best.wordCount}w)`);
    for (const d of dupes) {
      console.log(`  retire ${d.slug} (${d.wordCount}w)`);
      if (APPLY) await prisma.seoArticle.update({ where: { id: d.id }, data: { status: 'RETIRED' } });
      retired++;
    }
  }
  console.log(APPLY ? `RETIRED ${retired}` : `DRY RUN: would retire ${retired} of ${arts.length} results posts`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
