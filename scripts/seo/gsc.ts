/**
 * Step 2 — pull Search Console data (queries + pages) for the last 28 days.
 *
 * Requires GSC_SITE_URL and GSC_SERVICE_ACCOUNT_JSON (path or raw JSON). When
 * they are absent this step is skipped and the bot simply runs on public data.
 */
import { gscQuery, log, prisma, todayUtc } from './lib';

export async function syncGsc(): Promise<{ rows: number; skipped: boolean }> {
  let rows;
  try {
    rows = await gscQuery(28, 'query');
  } catch (err) {
    log('GSC skipped:', err instanceof Error ? err.message : err);
    return { rows: 0, skipped: true };
  }
  if (!rows) {
    log('GSC not configured (GSC_SITE_URL / GSC_SERVICE_ACCOUNT_JSON missing) — skipping');
    return { rows: 0, skipped: true };
  }

  const date = todayUtc();
  let n = 0;
  for (const row of rows) {
    const term = (row.keys?.[0] ?? '').trim().toLowerCase();
    if (!term) continue;
    const clicks = Math.round(row.clicks ?? 0);
    const impressions = Math.round(row.impressions ?? 0);
    const ctr = row.ctr ?? 0;
    const position = row.position ?? null;

    const existing = await prisma.seoKeyword.findUnique({
      where: { term },
      select: { id: true, bestPosition: true },
    });

    const kw = await prisma.seoKeyword.upsert({
      where: { term },
      create: {
        term,
        sources: 'gsc',
        clicks,
        impressions,
        ctr,
        position,
        bestPosition: position,
        lastSeenAt: new Date(),
      },
      update: {
        clicks,
        impressions,
        ctr,
        position,
        bestPosition:
          position !== null
            ? Math.min(position, existing?.bestPosition ?? position)
            : undefined,
        sources: existing ? 'gsc,autocomplete' : 'gsc',
        lastSeenAt: new Date(),
      },
      select: { id: true },
    });

    await prisma.seoKeywordMetric.upsert({
      where: { keywordId_date: { keywordId: kw.id, date } },
      create: { keywordId: kw.id, date, clicks, impressions, ctr, position },
      update: { clicks, impressions, ctr, position },
    });
    n++;
  }

  log(`GSC synced ${n} queries`);
  return { rows: n, skipped: false };
}

if (process.argv[1]?.includes('gsc')) {
  syncGsc()
    .then(() => prisma.$disconnect())
    .catch(async (err) => {
      log('gsc fatal', err);
      await prisma.$disconnect();
      process.exit(1);
    });
}
