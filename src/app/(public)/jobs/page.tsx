import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { serverTr } from '@/lib/i18n-server';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Daily Remote Jobs in Africa & Worldwide',
  description: 'Fresh remote and Africa-based jobs, ingested daily from public job APIs. Every listing links to the original employer posting.',
  path: '/jobs',
});

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ country?: string; q?: string }> }) {
  const { country, q } = await searchParams;
  const jobs = await prisma.job.findMany({
    where: {
      ...(country ? { country } : {}),
      ...(q ? { OR: [{ title: { contains: q } }, { company: { contains: q } }] } : {}),
    },
    orderBy: { postedAt: 'desc' },
    take: 80,
    select: { slug: true, title: true, company: true, location: true, country: true, category: true, salary: true, postedAt: true, source: true },
  });
  const countries = await prisma.job.groupBy({ by: ['country'], _count: true, orderBy: { country: 'asc' } });

  return (
    <main className="min-h-screen bg-[#F8F9FA] text-[#2a0a1a]">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="font-display text-3xl font-extrabold text-[#5c0632]">{await serverTr('jobs.title')}</h1>
        <p className="mt-2 text-sm text-[#6b5663]">{await serverTr('jobs.sub')}</p>
        <form className="mt-6 flex flex-wrap gap-2" action="/jobs">
          <input name="q" defaultValue={q} placeholder={await serverTr('jobs.search')} className="rounded-lg border border-[#dcc3cf] px-3 py-2 text-sm" />
          <select name="country" defaultValue={country || ''} className="rounded-lg border border-[#dcc3cf] px-3 py-2 text-sm">
            <option value="">{await serverTr('jobs.country')}</option>
            {countries.map((c) => <option key={c.country} value={c.country}>{c.country} ({c._count})</option>)}
          </select>
          <button className="rounded-lg bg-[#5c0632] px-4 py-2 text-sm font-semibold text-white">{await serverTr('nav.search')}</button>
        </form>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((j) => (
            <Link key={j.slug} href={`/jobs/${j.slug}`} className="rounded-2xl border border-[#ecd8e1] bg-white p-5 hover:border-[#c8a45c]">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#b08d9e]">{j.category || j.country}</p>
              <h2 className="mt-1 font-bold leading-snug">{j.title}</h2>
              <p className="mt-1 text-sm text-[#6b5663]">{j.company} · {j.location}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-[#8a6b7b]">
                <span>{j.postedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <span>{j.source}</span>
              </div>
            </Link>
          ))}
        </div>
        {jobs.length === 0 && <p className="mt-10 text-center text-[#8a6b7b]">No jobs yet — the daily import runs each morning.</p>}
      </div>
    </main>
  );
}
