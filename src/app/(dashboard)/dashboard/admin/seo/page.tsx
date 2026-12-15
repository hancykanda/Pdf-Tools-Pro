import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { AdminNav } from '@/components/dashboard/AdminNav';
import { SeoRunButton } from '@/components/dashboard/seo-run-button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export const dynamic = 'force-dynamic';

const nf = new Intl.NumberFormat('en-US');

export default async function AdminSeoPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');
  if (user.role !== 'ADMIN') redirect('/dashboard');

  const [lastRun, runs, counts, targets, recentArticles, gsc, publishedTotal] = await Promise.all([
    prisma.seoRun.findFirst({ orderBy: { runDate: 'desc' } }),
    prisma.seoRun.findMany({ orderBy: { runDate: 'desc' }, take: 7 }),
    prisma.seoKeyword.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.seoKeyword.findMany({
      where: { status: 'TARGETED' },
      orderBy: [{ score: 'desc' }, { impressions: 'desc' }],
      take: 25,
      select: {
        term: true, score: true, difficulty: true, volume: true, position: true,
        impressions: true, clicks: true, intent: true, targetPath: true,
      },
    }),
    prisma.seoArticle.findMany({
      orderBy: { publishedAt: 'desc' },
      take: 15,
      select: { slug: true, title: true, category: true, wordCount: true, publishedAt: true, primaryKeyword: true },
    }),
    prisma.seoKeyword.aggregate({
      where: { impressions: { gt: 0 } },
      _sum: { clicks: true, impressions: true },
    }),
    prisma.seoArticle.count({ where: { status: 'PUBLISHED' } }),
  ]);

  const statusCount = (s: string) => counts.find((c) => c.status === s)?._count._all ?? 0;

  const kpis = [
    { label: 'Keywords tracked', value: nf.format(counts.reduce((a, c) => a + c._count._all, 0)) },
    { label: 'Open targets', value: nf.format(statusCount('TARGETED')) },
    { label: 'Guides published', value: nf.format(publishedTotal) },
    {
      label: 'GSC (28 days)',
      value: `${nf.format(gsc._sum.clicks ?? 0)} clicks`,
      sub: `${nf.format(gsc._sum.impressions ?? 0)} impressions`,
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-foreground">SEO keyword bot</h1>
          <p className="mt-1 text-muted-foreground">
            Harvests Google autocomplete and Search Console daily, scores opportunities, and auto-publishes guides at{' '}
            <Link href="/learn" className="font-semibold text-[#5c0632] hover:underline">/learn</Link>.
          </p>
        </div>
        <SeoRunButton />
      </div>

      <AdminNav />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-border bg-white p-5">
            <p className="text-sm font-medium text-muted-foreground">{k.label}</p>
            <p className="mt-2 font-display text-2xl font-bold text-foreground">{k.value}</p>
            {k.sub && <p className="text-xs text-muted-foreground">{k.sub}</p>}
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Last run</CardTitle>
          <CardDescription>
            {lastRun
              ? `${lastRun.runDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })} — ${lastRun.newKeywords} new keywords, ${lastRun.published} published`
              : 'The bot has not run yet.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {lastRun ? (
            <div className="space-y-3 text-sm">
              <div className="flex flex-wrap gap-x-6 gap-y-1">
                <span><span className="text-muted-foreground">Keywords found:</span> <strong>{nf.format(lastRun.keywordsFound)}</strong></span>
                <span><span className="text-muted-foreground">New:</span> <strong>{nf.format(lastRun.newKeywords)}</strong></span>
                <span><span className="text-muted-foreground">Opportunities:</span> <strong>{nf.format(lastRun.opportunities)}</strong></span>
                <span><span className="text-muted-foreground">Published:</span> <strong>{nf.format(lastRun.published)}</strong></span>
              </div>
              {lastRun.notes && <p className="text-xs text-muted-foreground">{lastRun.notes}</p>}
              <div className="flex flex-wrap gap-3 pt-1 text-xs text-muted-foreground">
                {runs.map((r) => (
                  <span key={r.id}>{r.runDate.toISOString().slice(5, 10)}: {r.published} published, {r.newKeywords} new</span>
                ))}
              </div>
            </div>
          ) : (
            <p className="py-4 text-sm text-muted-foreground">
              Run it once with <code className="rounded bg-muted px-1.5 py-0.5">npm run seo:daily</code>, or press “Run the bot now”.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Top opportunities ({nf.format(statusCount('TARGETED'))})</CardTitle>
          <CardDescription>Sorted by opportunity score — page-2 rankings and high-demand gaps come first.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">Keyword</th>
                  <th className="py-2 pr-3">Score</th>
                  <th className="py-2 pr-3">Difficulty</th>
                  <th className="py-2 pr-3">Position</th>
                  <th className="py-2 pr-3">Impr.</th>
                  <th className="py-2 pr-3">Target</th>
                </tr>
              </thead>
              <tbody>
                {targets.length === 0 ? (
                  <tr><td colSpan={6} className="py-8 text-center text-muted-foreground">No scored opportunities yet.</td></tr>
                ) : (
                  targets.map((t) => (
                    <tr key={t.term} className="border-b last:border-0">
                      <td className="py-2.5 pr-3 font-medium">{t.term}<div className="text-xs text-muted-foreground">{t.intent}</div></td>
                      <td className="py-2.5 pr-3 font-semibold">{t.score.toFixed(1)}</td>
                      <td className="py-2.5 pr-3">{t.difficulty ?? '—'}</td>
                      <td className="py-2.5 pr-3">{t.position ? t.position.toFixed(1) : '—'}</td>
                      <td className="py-2.5 pr-3">{nf.format(t.impressions)}</td>
                      <td className="py-2.5 pr-3 text-xs text-muted-foreground">{t.targetPath ?? 'not written yet'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Auto-published guides ({nf.format(publishedTotal)})</CardTitle>
          <CardDescription>Each row is live at /learn/&lt;slug&gt; and listed in the sitemap.</CardDescription>
        </CardHeader>
        <CardContent>
          {recentArticles.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Nothing published yet.</p>
          ) : (
            <ul className="divide-y">
              {recentArticles.map((a) => (
                <li key={a.slug} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="min-w-0">
                    <Link href={`/learn/${a.slug}`} className="font-semibold text-foreground hover:text-primary">{a.title}</Link>
                    <div className="text-xs text-muted-foreground">
                      /learn/{a.slug} · {a.category} · {nf.format(a.wordCount)} words · target: {a.primaryKeyword}
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {a.publishedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
