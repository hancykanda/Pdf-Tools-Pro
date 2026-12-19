/**
 * Step 1 — harvest keywords from Google autocomplete.
 *
 * Expands a small seed list with query modifiers and stores every suggestion as
 * a `SeoKeyword`. The number of suggestion lists a term appears in is used as a
 * free "demand breadth" proxy, because we do not pay for a keyword API.
 */
import { SEED_TOPICS, MODIFIERS, TOOL_SEEDS, TOOL_MODIFIERS, isBlocked, log, prisma } from './lib';

const SUGGEST_URL = 'https://suggestqueries.google.com/complete/search';

async function suggest(query: string, retries = 2): Promise<string[]> {
  const url = `${SUGGEST_URL}?client=firefox&hl=en&gl=tz&q=${encodeURIComponent(query)}`;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfSeoBot/1.0)' },
        signal: AbortSignal.timeout(8000),
      });
      if (!res.ok) throw new Error(`status ${res.status}`);
      const json = (await res.json()) as [string, string[]];
      return Array.isArray(json?.[1]) ? json[1].map((s) => s.trim().toLowerCase()) : [];
    } catch (err) {
      if (attempt === retries) {
        log('suggest failed:', query, err instanceof Error ? err.message : err);
        return [];
      }
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  return [];
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const i = cursor++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function harvest(): Promise<{ found: number; created: number }> {
  const queries: { q: string; seed: string }[] = [];
  const seenQ = new Set<string>();
  const addQ = (q: string, seed: string) => {
    const key = q.trim().toLowerCase();
    if (seenQ.has(key)) return;
    seenQ.add(key);
    queries.push({ q, seed });
  };
  for (const seed of SEED_TOPICS) {
    addQ(seed, seed);
    // A subset of modifiers keeps the run fast and polite.
    for (const m of MODIFIERS.slice(1, 9)) addQ(`${seed}${m}`, seed);
  }
  // PDF-tool queries: high commercial intent, tailored modifiers.
  for (const seed of TOOL_SEEDS) {
    for (const m of TOOL_MODIFIERS) addQ(`${seed}${m}`, seed);
  }

  log(`harvesting ${queries.length} suggestion lists…`);
  const breadth = new Map<string, number>();
  const seedOf = new Map<string, string>();

  await mapLimit(queries, 5, async ({ q, seed }) => {
    const suggestions = await suggest(q);
    for (const term of suggestions) {
      if (term.length < 3 || term.length > 90) continue;
      if (isBlocked(term)) continue;
      breadth.set(term, (breadth.get(term) ?? 0) + 1);
      if (!seedOf.has(term)) seedOf.set(term, seed);
    }
    await new Promise((r) => setTimeout(r, 60));
    return null;
  });

  // Seeds are always tracked, even if autocomplete returned nothing for them.
  for (const seed of [...SEED_TOPICS, ...TOOL_SEEDS]) if (!breadth.has(seed)) breadth.set(seed, 1);

  let created = 0;
  const existing = new Set(
    (await prisma.seoKeyword.findMany({ select: { term: true } })).map((k) => k.term),
  );

  for (const [term, count] of breadth) {
    const isNew = !existing.has(term);
    await prisma.seoKeyword.upsert({
      where: { term },
      create: {
        term,
        sources: isNew ? 'autocomplete' : 'autocomplete',
        volume: count,
        note: `seed: ${seedOf.get(term) ?? 'n/a'}`,
        lastSeenAt: new Date(),
      },
      update: {
        volume: Math.max(count, 1),
        lastSeenAt: new Date(),
      },
    });
    if (isNew) created++;
  }

  log(`harvest done: ${breadth.size} terms seen, ${created} new`);
  return { found: breadth.size, created };
}

if (process.argv[1]?.includes('harvest')) {
  harvest()
    .then(() => prisma.$disconnect())
    .catch(async (err) => {
      log('harvest fatal', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
