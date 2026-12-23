/**
 * Research and seed NECTA 2026 results keywords (real Google autocomplete EN/SW
 * + curated long-tail clusters) into SeoKeyword for the article generator.
 * No invented search volumes or facts: `volume` reflects autocomplete breadth only.
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const SUGGEST = 'https://suggestqueries.google.com/complete/search';

const SEEDS = [
  'necta results 2026', 'sfna results 2026', 'ftna results 2026',
  'standard four results 2026', 'form two results 2026',
  'matokeo ya darasa la nne 2026', 'matokeo ya kidato cha pili 2026',
  'matokeo necta 2026', 'necta sfna 2026', 'necta ftna 2026',
  'psle 2026 results', 'acsee 2026 results', 'csee 2025 results',
  'how to check necta results', 'jinsi ya kuangalia matokeo',
];

const REGIONS = [
  'arusha', 'dar es salaam', 'dodoma', 'geita', 'iringa', 'kagera', 'katavi',
  'kigoma', 'kilimanjaro', 'lindi', 'manyara', 'mara', 'mbeya', 'morogoro',
  'mtwara', 'mwanza', 'njombe', 'pwani', 'rukwa', 'ruvuma', 'shinyanga',
  'simiyu', 'singida', 'songwe', 'tabora', 'tanga', 'zanzibar',
];

const CURATED = [
  'necta 2026 results', 'sfna 2026 results', 'ftna 2026 results',
  'matokeo ya darasa la nne 2026', 'matokeo ya kidato cha pili 2026',
  'matokeo ya necta 2026 leo', 'necta results released today 2026',
  'how to check sfna results 2026', 'how to check ftna results 2026',
  'jinsi ya kuangalia matokeo ya darasa la nne 2026',
  'jinsi ya kuangalia matokeo ya kidato cha pili 2026',
  'necta results portal 2026', 'matokeo.necta.go.tz 2026',
  'onlinesys necta go tz results 2026', 'sfna results by region 2026',
  'ftna results by district 2026', 'sfna grade a b c d 2026',
  'ftna division 1 2 3 4 0 explained', 'how to read sfna results',
  'how to read ftna results', 'what to do after sfna 2026 results',
  'what to do after ftna 2026 results', 'standard four selection to form one 2026',
  'sfna 2026 results pdf download', 'ftna 2026 results pdf download',
  'check necta results by index number 2026',
  'necta results 2026 not showing up', 'necta results 2026 school list',
  'matokeo ya darasa la nne kwa mkoa 2026',
  'matokeo ya kidato cha pili kwa mkoa 2026',
  'matokeo ya sfna 2025', 'matokeo ya ftna 2025',
  'sfna 2025 results by region', 'ftna 2025 results by region',
  'sfna 2024 results by region', 'ftna 2024 results by region',
  'sfna 2023 results by region', 'ftna 2023 results by region',
  'necta sfna results archive', 'necta ftna results archive',
];
for (const r of REGIONS) {
  CURATED.push(`sfna results 2026 ${r}`, `ftna results 2026 ${r}`,
    `matokeo ya darasa la nne ${r} 2026`, `matokeo ya kidato cha pili ${r} 2026`);
}

async function suggest(query: string, hl: 'en' | 'sw'): Promise<string[]> {
  const url = `${SUGGEST}?client=firefox&hl=${hl}&gl=tz&q=${encodeURIComponent(query)}`;
  try {
    const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfSeoResearch/1.0)' }, signal: AbortSignal.timeout(8000) });
    if (!r.ok) return [];
    const j = await r.json() as [string, string[]];
    return Array.isArray(j?.[1]) ? j[1].map((s) => s.trim().toLowerCase()) : [];
  } catch { return []; }
}

async function main() {
  const found = new Map<string, number>();
  const add = (t: string, w = 1) => {
    const s = t.trim().toLowerCase().replace(/\s+/g, ' ');
    if (s.length < 8 || s.length > 110) return;
    found.set(s, (found.get(s) || 0) + w);
  };
  for (const t of CURATED) add(t, 3);

  console.log('researching autocomplete for', SEEDS.length, 'seeds (en + sw)…');
  await Promise.all(SEEDS.flatMap((s) => [
    suggest(s, 'en').then((list) => list.forEach((x) => add(x, 2))),
    suggest(s, 'sw').then((list) => list.forEach((x) => add(x, 2))),
  ]));

  // Region autocomplete for Swahili & English
  await Promise.all(['sfna results 2026', 'matokeo ya darasa la nne 2026', 'ftna results 2026'].flatMap((s) => [
    suggest(s, 'en').then((list) => list.forEach((x) => add(x, 1))),
    suggest(s, 'sw').then((list) => list.forEach((x) => add(x, 1))),
  ]));

  let created = 0;
  let updated = 0;
  for (const [term, breadth] of found) {
    const score = Math.min(98, 72 + Math.min(20, breadth * 2));
    const existing = await prisma.seoKeyword.findUnique({ where: { term }, select: { id: true, status: true } });
    if (existing) {
      await prisma.seoKeyword.update({ where: { id: existing.id }, data: { score: Math.max(score, 70), status: 'TARGETED', lastSeenAt: new Date() } });
      updated++;
    } else {
      await prisma.seoKeyword.create({ data: {
        term, intent: 'informational', sources: 'necta2026-research',
        volume: breadth, score, status: 'TARGETED',
        note: 'NECTA 2026 results release keyword cluster',
      } });
      created++;
    }
  }
  console.log(`keywords researched: ${found.size} | created ${created}, updated ${updated}`);
  await prisma.$disconnect();
}
main().catch((e) => { console.error(e); process.exit(1); });
