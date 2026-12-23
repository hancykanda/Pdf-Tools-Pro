/**
 * Deep Kiswahili keyword research for NECTA 2026 results (hl=sw, gl=tz).
 * Stores real Google autocomplete suggestions + curated Swahili long-tails
 * tagged `sw2026` in SeoKeyword for the Swahili article generator.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const SUGGEST = 'https://suggestqueries.google.com/complete/search';

const SEEDS = [
  'matokeo ya darasa la nne 2026', 'matokeo ya kidato cha pili 2026',
  'matokeo ya necta 2026', 'matokeo ya necta leo',
  'matokeo ya darasa la saba 2026', 'matokeo ya kidato cha nne 2026',
  'matokeo ya kidato cha sita 2026', 'sfna 2026', 'ftna 2026',
  'jinsi ya kuangalia matokeo ya darasa la nne',
  'jinsi ya kuangalia matokeo ya kidato cha pili',
  'matokeo ya darasa la nne kwa mkoa',
  'matokeo ya kidato cha pili kwa mkoa',
  'matokeo ya darasa la nne', 'matokeo ya kidato cha pili',
  'matokeo ya shule', 'matokeo ya necta',
  'kufahamu matokeo ya mtihani', 'kupakua matokeo ya necta',
];

const REGIONS = [
  'arusha', 'dar es salaam', 'dodoma', 'geita', 'iringa', 'kagera', 'katavi',
  'kigoma', 'kilimanjaro', 'lindi', 'manyara', 'mara', 'mbeya', 'morogoro',
  'mtwara', 'mwanza', 'njombe', 'pwani', 'rukwa', 'ruvuma', 'shinyanga',
  'simiyu', 'singida', 'songwe', 'tabora', 'tanga', 'zanzibar',
];

const CURATED = [
  'matokeo ya darasa la nne 2026 leo', 'matokeo ya kidato cha pili 2026 leo',
  'matokeo ya darasa la nne 2026 necta', 'matokeo ya kidato cha pili 2026 necta',
  'matokeo ya necta 2026 leo saa ngapi', 'matokeo ya sfna 2026', 'matokeo ya ftna 2026',
  'jinsi ya kuangalia matokeo ya darasa la nne 2026',
  'jinsi ya kuangalia matokeo ya kidato cha pili 2026',
  'jinsi ya kuangalia matokeo ya necta kwa namba ya mtihani',
  'jinsi ya kusoma matokeo ya darasa la nne',
  'jinsi ya kusoma matokeo ya kidato cha pili',
  'maana ya daraja a b c d kwenye matokeo ya darasa la nne',
  'maana ya divizeni kwenye matokeo ya kidato cha pili',
  'matokeo ya darasa la nne kwa wilaya 2026',
  'matokeo ya kidato cha pili kwa wilaya 2026',
  'matokeo ya shule za msingi 2026', 'matokeo ya shule za sekondari 2026',
  'baada ya matokeo ya darasa la nne nifanye nini',
  'baada ya matokeo ya kidato cha pili nifanye nini',
  'matokeo ya darasa la nne 2025', 'matokeo ya kidato cha pili 2025',
  'matokeo ya darasa la nne 2024', 'matokeo ya kidato cha pili 2024',
  'matokeo ya darasa la nne 2023', 'matokeo ya kidato cha pili 2023',
  'matokeo ya necta kwa mkoa wa arusha 2026',
  'matokeo ya necta kwa mkoa wa dar es salaam 2026',
  'pakua matokeo ya darasa la nne pdf', 'pakua matokeo ya kidato cha pili pdf',
  'matokeo ya mtihani wa kuhitimu darasa la nne',
  'matokeo ya mtihani wa kidato cha pili necta',
];
for (const r of REGIONS) {
  CURATED.push(
    `matokeo ya darasa la nne 2026 ${r}`,
    `matokeo ya kidato cha pili 2026 ${r}`,
    `matokeo ya darasa la nne ${r}`,
    `matokeo ya kidato cha pili ${r}`,
    `matokeo ya necta ${r} 2026`,
  );
}

async function suggest(query: string): Promise<string[]> {
  const url = `${SUGGEST}?client=firefox&hl=sw&gl=tz&q=${encodeURIComponent(query)}`;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfSwahiliResearch/1.0)' }, signal: AbortSignal.timeout(9000) });
    if (!r.ok) return [];
    const j = await r.json() as [string, string[]];
    return Array.isArray(j?.[1]) ? j[1].map((s) => s.trim().toLowerCase()) : [];
  } catch { return []; }
}

async function main() {
  const found = new Map<string, number>();
  const add = (t: string, w = 1) => {
    const s = t.trim().toLowerCase().replace(/\s+/g, ' ');
    if (s.length < 10 || s.length > 110) return;
    found.set(s, (found.get(s) || 0) + w);
  };
  for (const t of CURATED) add(t, 3);
  console.log('researching Kiswahili autocomplete (hl=sw, gl=tz)…');
  await Promise.all(SEEDS.map((s) => suggest(s).then((list) => list.forEach((x) => add(x, 2)))));
  await Promise.all(['matokeo ya darasa la nne 2026', 'matokeo ya kidato cha pili 2026', 'matokeo ya necta'].map((s) =>
    suggest(s).then((list) => list.forEach((x) => add(x, 1)))));

  let created = 0, updated = 0;
  for (const [term, breadth] of found) {
    const score = Math.min(99, 78 + Math.min(18, breadth * 2));
    const existing = await prisma.seoKeyword.findUnique({ where: { term }, select: { id: true, sources: true } });
    const sources = existing?.sources?.includes('sw2026') ? existing.sources : `${existing?.sources ? existing.sources + ',' : ''}sw2026`;
    if (existing) {
      await prisma.seoKeyword.update({ where: { id: existing.id }, data: { sources, status: 'TARGETED', score: Math.max(score, 75), lastSeenAt: new Date() } });
      updated++;
    } else {
      await prisma.seoKeyword.create({ data: {
        term, intent: 'informational', sources: 'sw2026', volume: breadth,
        score, status: 'TARGETED', note: 'Kiswahili NECTA 2026 results cluster',
      } });
      created++;
    }
  }
  console.log(`Kiswahili keywords: ${found.size} | created ${created}, updated ${updated}`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
