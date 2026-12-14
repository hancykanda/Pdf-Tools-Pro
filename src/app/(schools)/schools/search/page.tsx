import type { Metadata } from 'next';
import Link from 'next/link';
import { MapPin, Search } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getSchools, getRegions, SCHOOL_TYPES, schoolTypeSlug } from '@/lib/schools';
import { breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { JsonLd } from '@/components/seo/JsonLd';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Search Schools in Tanzania',
    description: 'Filter schools in Tanzania by name, region and school type using the ZevPdf Schools directory.',
    path: '/schools/search',
  }),
  robots: { index: false, follow: true },
};

export default async function SchoolsSearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; region?: string; type?: string; page?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const { items, total, page, totalPages } = await getSchools({
    q: params.q, region: params.region, type: params.type, sort: params.sort, page: params.page ? Number(params.page) : 1,
  });
  const regions = await getRegions();

  const query = (extra: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    if (params.q) p.set('q', params.q);
    if (params.region) p.set('region', params.region);
    if (params.type) p.set('type', params.type);
    if (params.sort) p.set('sort', params.sort);
    for (const [k, v] of Object.entries(extra)) {
      if (v === undefined || v === '') p.delete(k); else p.set(k, v);
    }
    const s = p.toString();
    return `/schools/search${s ? `?${s}` : ''}`;
  };

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Schools', path: '/schools' }, { name: 'Search', path: '/schools/search' }])} />
      <div className="sc-inner py-10">
        <h1 className="sc-title mb-2">Find a school</h1>
        <p className="text-slate-600 mb-8">{total} schools found</p>

        <form method="get" action="/schools/search" className="mb-8 grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-5">
          <div className="relative sm:col-span-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input name="q" defaultValue={params.q} placeholder="School name or area" className="w-full rounded-lg border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-[#0f6b46]" />
          </div>
          <select name="region" defaultValue={params.region || ''} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none">
            <option value="">All regions</option>
            {regions.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select name="type" defaultValue={params.type || ''} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none">
            <option value="">All types</option>
            {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select name="sort" defaultValue={params.sort || ''} className="rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none" aria-label="Sort results">
            <option value="">Sort: Name (A–Z)</option>
            <option value="rating">Sort: Top rated</option>
            <option value="newest">Sort: Newest</option>
          </select>
          <button type="submit" className="rounded-lg bg-[#0f6b46] px-5 py-2.5 text-sm font-bold text-white sm:col-span-5">Apply filters</button>
        </form>

        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">No schools match these filters yet.</div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((s) => (
              <Link key={s.id} href={`/schools/school/${s.slug}`} className="group flex gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-[#0f6b46] hover:shadow-md transition-all">
                {s.logoUrl && (
                  <img src={s.logoUrl} alt={`${s.name} logo`} className="h-14 w-14 shrink-0 rounded-lg border border-slate-100 bg-white object-contain p-1" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#0f6b46]">{s.type}</p>
                  <h2 className="mt-1 font-display text-lg font-bold text-slate-900 group-hover:text-[#0f6b46]">{s.name}</h2>
                  <p className="mt-2 flex items-center gap-1 text-sm text-slate-500"><MapPin className="h-4 w-4" /> {s.region}{s.district ? `, ${s.district}` : ''}</p>
                  {s.ratingCount > 0 && (
                    <p className="mt-1 text-sm font-semibold text-amber-600">★ {s.ratingAvg.toFixed(1)} <span className="font-normal text-slate-400">({s.ratingCount})</span></p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="mt-8 flex items-center gap-4" aria-label="Pagination">
            {page > 1 && <Link href={query({ page: String(page - 1) })} className="font-semibold text-[#0f6b46]">Previous</Link>}
            <span className="text-sm text-slate-500">Page {page} of {totalPages}</span>
            {page < totalPages && <Link href={query({ page: String(page + 1) })} className="font-semibold text-[#0f6b46]">Next</Link>}
          </nav>
        )}
      </div>
    </>
  );
}
