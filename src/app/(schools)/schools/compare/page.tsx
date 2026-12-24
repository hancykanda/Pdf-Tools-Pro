import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, BadgeCheck, Star } from 'lucide-react';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { getCurrentShortlist } from '@/lib/shortlist';
import { parseNectaResults, divisionOneRate } from '@/lib/necta';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Compare schools side by side',
    description: 'Compare fees, ratings, NECTA results, boarding, transport and contact details for up to four Tanzanian schools.',
    path: '/schools/compare',
  }),
};

function arr(raw: string | null): string[] {
  if (!raw) return [];
  try { const v = JSON.parse(raw); return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []; } catch { return []; }
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ schools?: string }>;
}) {
  const { schools: listParam } = await searchParams;
  const shortlist = await getCurrentShortlist();

  const requested = (listParam ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 4);

  const slugs = requested.length ? requested : (shortlist?.items.map((s) => s.slug).slice(0, 4) ?? []);

  const schools = slugs.length
    ? await prisma.school.findMany({
        where: { slug: { in: slugs }, published: true },
        select: {
          slug: true, name: true, type: true, region: true, district: true,
          feePrimary: true, feeNursery: true, ratingAvg: true, ratingCount: true,
          verified: true, features: true, nectaResults: true, foundedYear: true,
          phone: true, email: true, website: true, curriculum: true,
          studentsCount: true, teachersCount: true, studentRatio: true,
          transportRoutes: { where: { active: true }, select: { id: true } },
        },
      }).catch(() => [])
    : [];

  // Keep the order the visitor supplied, not the DB order.
  const ordered = slugs.map((slug) => schools.find((s) => s.slug === slug)).filter((s): s is NonNullable<typeof s> => !!s);

  const columns = ordered.map((s) => {
    const results = parseNectaResults(s.nectaResults);
    const latest = results.at(-1) ?? null;
    return {
      school: s,
      boarding: arr(s.features).some((f) => /boarding/i.test(f)),
      latest,
      divOne: latest ? Math.round(divisionOneRate(latest) * 100) : null,
      transport: s.transportRoutes.length,
    };
  });

  const rows: { label: string; render: (c: (typeof columns)[number]) => React.ReactNode }[] = [
    { label: 'Type', render: (c) => c.school.type },
    { label: 'Location', render: (c) => `${c.school.region}${c.school.district ? `, ${c.school.district}` : ''}` },
    { label: 'Verified', render: (c) => c.school.verified ? <span className="cmp-yes"><BadgeCheck className="h-4 w-4" /> Verified</span> : <span className="cmp-no">Not verified</span> },
    { label: 'Parent rating', render: (c) => c.school.ratingCount > 0 ? <span className="cmp-rating"><Star className="h-4 w-4" /> {c.school.ratingAvg.toFixed(1)} <em>({c.school.ratingCount})</em></span> : <span className="cmp-no">No ratings yet</span> },
    { label: 'Boarding', render: (c) => c.boarding ? 'Boarding available' : 'Day school' },
    { label: 'Primary fee', render: (c) => c.school.feePrimary || <span className="cmp-no">Not published</span> },
    { label: 'Nursery / A-Level fee', render: (c) => c.school.feeNursery || <span className="cmp-no">Not published</span> },
    { label: 'Latest NECTA GPA', render: (c) => c.latest ? <span>{c.latest.gpa ?? '—'} {c.latest.gpaLabel ? <em className="cmp-muted">({c.latest.gpaLabel})</em> : null}<br /><span className="cmp-muted">{c.latest.type.toUpperCase()} {c.latest.year}</span></span> : <span className="cmp-no">No results on file</span> },
    { label: 'Division I rate', render: (c) => c.divOne !== null ? `${c.divOne}%` : <span className="cmp-no">—</span> },
    { label: 'School bus routes', render: (c) => c.transport > 0 ? `${c.transport} route${c.transport === 1 ? '' : 's'}` : <span className="cmp-no">Not published</span> },
    { label: 'Students', render: (c) => c.school.studentsCount ?? <span className="cmp-no">—</span> },
    { label: 'Teachers', render: (c) => c.school.teachersCount ?? <span className="cmp-no">—</span> },
    { label: 'Founded', render: (c) => c.school.foundedYear ?? <span className="cmp-no">—</span> },
    { label: 'Curriculum', render: (c) => c.school.curriculum || <span className="cmp-no">—</span> },
  ];

  return (
    <div className="sc-section">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Schools', path: '/schools' }, { name: 'Compare', path: '/schools/compare' }])} />
      <div className="sc-inner" style={{ maxWidth: 1200 }}>
        <Link href="/schools/shortlist" className="mb-4 inline-flex min-h-[40px] items-center gap-1.5 text-sm font-semibold text-[#8a6b7b] hover:text-[#5c0632]">
          <ArrowLeft className="h-4 w-4" /> Back to shortlist
        </Link>
        <h1 className="sc-title" style={{ marginBottom: 6 }}>Compare schools</h1>
        <p className="sc-sub">
          Fees, results, boarding and transport side by side. Save schools to your shortlist and compare up to four at once.
        </p>

        {columns.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-10 text-center">
            <p className="text-sm text-[#8a6b7b]">Save at least two schools to compare them.</p>
            <Link href="/schools/search" className="mt-5 inline-block rounded-xl bg-[#5c0632] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]">
              Find schools
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6 overflow-x-auto rounded-2xl border border-[#ecd8e1] bg-white">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="sticky left-0 z-10 w-44 border-b border-[#f6ecef] bg-white p-3 text-left text-xs font-bold uppercase tracking-wide text-[#8a6b7b]">Compare</th>
                    {columns.map((c) => (
                      <th key={c.school.slug} className="border-b border-l border-[#f6ecef] p-3 text-left align-top">
                        <Link href={`/schools/school/${c.school.slug}`} className="font-display text-base font-bold leading-snug text-[#2a0a1a] hover:text-[#5c0632]">
                          {c.school.name}
                        </Link>
                        <div className="mt-1 text-xs font-normal text-[#8a6b7b]">{c.school.type}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.label} className="odd:bg-[#fdf9fb]">
                      <th scope="row" className="sticky left-0 z-10 border-b border-[#f6ecef] bg-inherit p-3 text-left text-xs font-bold uppercase tracking-wide text-[#8a6b7b]">{row.label}</th>
                      {columns.map((c) => (
                        <td key={c.school.slug} className="border-b border-l border-[#f6ecef] p-3 align-top text-[#3d1128]">{row.render(c)}</td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <th scope="row" className="sticky left-0 z-10 bg-white p-3" />
                    {columns.map((c) => (
                      <td key={c.school.slug} className="border-l border-[#f6ecef] p-3">
                        <Link href={`/schools/school/${c.school.slug}`} className="inline-flex min-h-[40px] items-center text-sm font-bold text-[#5c0632] hover:underline">View profile →</Link>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-wrap gap-3">
              <Link href="/schools/apply" className="rounded-xl bg-[#5c0632] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#450425]">
                Apply to these schools
              </Link>
              <Link href="/schools/shortlist" className="rounded-xl border border-[#ecd8e1] bg-white px-5 py-2.5 text-sm font-semibold text-[#5c0632] hover:border-[#c8a45c]">
                Manage shortlist
              </Link>
            </div>
            <p className="mt-3 text-xs text-[#8a6b7b]">
              Fees and NECTA figures are shown exactly as published by schools and NECTA. Blank means the school has not published it.
            </p>
          </>
        )}
      </div>
    </div>
  );
}