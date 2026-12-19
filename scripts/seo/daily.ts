/**
 * The daily SEO run.
 *
 *   harvest (autocomplete) → sync GSC → score → auto-publish articles → report
 *
 * Intended to run from cron once a day, e.g.
 *   15 4 * * * cd /www/wwwroot/zevpdf.com && npm run seo:daily >> /var/log/zevpdf-seo.log 2>&1
 */
import { log, prisma, sendNtfy, todayUtc } from './lib';
import { harvest } from './harvest';
import { syncGsc } from './gsc';
import { scoreKeywords } from './score';
import { generateArticles } from './generate';

export async function daily(): Promise<void> {
  const runDate = todayUtc();
  // The bot can run more than once per day: keep the day's published total cumulative.
  const existingRun = await prisma.seoRun.findUnique({ where: { runDate }, select: { published: true } });
  const prevPublished = existingRun?.published ?? 0;
  const run = await prisma.seoRun.upsert({
    where: { runDate },
    create: { runDate },
    update: { startedAt: new Date(), finishedAt: null },
  });

  const notes: string[] = [];
  let keywordsFound = 0;
  let newKeywords = 0;
  let published = 0;

  try {
    const h = await harvest();
    keywordsFound = h.found;
    newKeywords = h.created;
  } catch (err) {
    notes.push(`harvest failed: ${err instanceof Error ? err.message : err}`);
    log('harvest failed', err);
  }

  try {
    const g = await syncGsc();
    notes.push(g.skipped ? 'GSC not configured (public data only)' : `GSC rows: ${g.rows}`);
  } catch (err) {
    notes.push(`GSC failed: ${err instanceof Error ? err.message : err}`);
  }

  try {
    await scoreKeywords();
  } catch (err) {
    notes.push(`score failed: ${err instanceof Error ? err.message : err}`);
  }

  try {
    const g = await generateArticles();
    published = g.published;
    if (g.slugs.length) notes.push(`published: ${g.slugs.join(', ')}`);
  } catch (err) {
    notes.push(`generate failed: ${err instanceof Error ? err.message : err}`);
  }

  const [opportunities, topWins, totalArticles, clicks7, impressions7] = await Promise.all([
    prisma.seoKeyword.count({ where: { status: 'TARGETED' } }),
    prisma.seoKeyword.findMany({
      where: { status: 'TARGETED' },
      orderBy: { score: 'desc' },
      take: 3,
      select: { term: true, score: true, position: true },
    }),
    prisma.seoArticle.count({ where: { status: 'PUBLISHED' } }),
    prisma.seoKeyword.aggregate({ _sum: { clicks: true } }),
    prisma.seoKeyword.aggregate({ _sum: { impressions: true } }),
  ]);

  const cumulativePublished = prevPublished + published;
  await prisma.seoRun.update({
    where: { id: run.id },
    data: {
      finishedAt: new Date(),
      keywordsFound,
      newKeywords,
      opportunities,
      published: cumulativePublished,
      notes: notes.join(' | ').slice(0, 4000),
    },
  });

  const lines = [
    `New keywords: ${newKeywords} (tracked: ${keywordsFound})`,
    `Open opportunities: ${opportunities}`,
    `Auto-published today: ${cumulativePublished} (+${published} this run, total ${totalArticles})`,
    `GSC 28d: ${clicks7._sum.clicks ?? 0} clicks / ${impressions7._sum.impressions ?? 0} impressions`,
    topWins.length
      ? `Top targets: ${topWins.map((w) => `${w.term}${w.position ? ` (pos ${w.position.toFixed(1)})` : ''}`).join('; ')}`
      : 'Top targets: none yet',
  ];
  await sendNtfy('ZevPdf SEO daily', lines.join('\n'));
  log(lines.join('\n'));
}

if (process.argv[1]?.includes('daily')) {
  daily()
    .then(() => prisma.$disconnect())
    .catch(async (err) => {
      log('daily fatal', err);
      await sendNtfy('ZevPdf SEO daily FAILED', String(err instanceof Error ? err.stack ?? err.message : err).slice(0, 500));
      await prisma.$disconnect();
      process.exit(1);
    });
}
