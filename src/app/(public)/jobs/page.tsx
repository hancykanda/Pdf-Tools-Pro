import type { Metadata } from 'next';
import Link from 'next/link';
import { headers } from 'next/headers';
import type { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { serverTr } from '@/lib/i18n-server';
import { visitorCountry, countryName } from '@/lib/geoip';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Daily Jobs Near You & Worldwide',
  description: 'Fresh jobs matched to your country plus worldwide remote roles. Every listing links to the original employer posting.',
  path: '/jobs',
});

export default async function JobsPage({ searchParams }: { searchParams: Promise<{ country?: string; q?: string }> }) {
  const { country, q } = await searchParams;
  // IPinfo Lite: only the country code is used; no IP is stored.
  const detected = await visitorCountry(await headers());
  // IPinfo returns ISO codes (TZ) while stored job countries are names
  // (Tanzania) — normalise before querying.
  const requested = country || detected?.code || 'Worldwide';
  const selected = /^[A-Za-z]{2}$/.test(requested) ? countryName(requested.toUpperCase()) : requested;
  const shownName = selected === 'Worldwide' ? 'Worldwide' : selected;

  const clauses: Prisma.JobWhereInput[] = [];
  if (q) clauses.push({ OR: [{ title: { contains: q } }, { company: { contains: q } }] });
  // Local jobs for the visitor's country + remote jobs open worldwide.
  if (selected !== 'Worldwide') clauses.push({ OR: [{ country: selected }, { country: 'Worldwide' }] });

  const [jobs, countries] = await Promise.all([
    prisma.job.findMany({
      where: { AND: clauses },
      orderBy: { postedAt: 'desc' },
      take: 80,
      select: { slug: true, title: true, company: true, location: true, country: true, category: true, salary: true, postedAt: true, source: true },
    }),
    prisma.job.groupBy({ by: ['country'], _count: true, orderBy: { country: 'asc' } }),
  ]);

  return (
    <main className="min-h-screen bg-[#F8F9FA] text-[#2a0a1a]">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <h1 className="font-display text-3xl font-extrabold text-[#5c0632]">{await serverTr('jobs.title')}</h1>
        <p className="mt-2 text-sm text-[#6b5663]">{await serverTr('jobs.sub')}</p>
        <p className="mt-4 rounded-xl border border-[#ecd8e1] bg-white px-4 py-3 text-sm">
          Showing jobs for <strong>{shownName}</strong>
          {detected && !country && <span className="text-[#8a6b7b]"> (detected from your IP via IPinfo Lite)</span>}
          {selected !== 'Worldwide' && <Link href="/jobs?country=Worldwide" className="ml-3 font-semibold text-[#5c0632] underline">Show worldwide →</Link>}
        </p>
        <form className="mt-6 flex flex-wrap gap-2" action="/jobs">
          <input name="q" defaultValue={q} placeholder={await serverTr('jobs.search')} className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-[#dcc3cf] px-3 py-2.5 text-sm" />
          <select name="country" defaultValue={selected} className="min-h-[44px] max-w-full min-w-0 flex-1 rounded-lg border border-[#dcc3cf] px-3 py-2.5 text-sm">
            <option value="Worldwide">Worldwide</option>
            {countries.map((c) => <option key={c.country} value={c.country}>{c.country} ({c._count})</option>)}
          </select>
          <button className="min-h-[44px] rounded-lg bg-[#5c0632] px-4 py-2.5 text-sm font-semibold text-white">{await serverTr('nav.search')}</button>
        </form>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((j) => (
            <Link key={j.slug} href={`/jobs/${j.slug}`} className="rounded-2xl border border-[#ecd8e1] bg-white p-5 hover:border-[#c8a45c]">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#b08d9e]">{j.category || j.country}</p>
              <h2 className="mt-1 font-bold leading-snug break-words">{j.title}</h2>
              <p className="mt-1 text-sm text-[#6b5663] break-words">{j.company} · {j.location}</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8a6b7b]">
                <span>{j.postedAt.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <span>{j.source}</span>
              </div>
            </Link>
          ))}
        </div>
        {jobs.length === 0 && (
          <p className="mt-10 text-center text-[#8a6b7b]">
            No jobs yet for {shownName}. <Link href="/jobs?country=Worldwide" className="font-semibold text-[#5c0632] underline">Browse worldwide →</Link>
          </p>
        )}
      </div>
    </main>
  );
}
