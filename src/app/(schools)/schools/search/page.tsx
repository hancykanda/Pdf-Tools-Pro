import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, MapPin, RotateCcw, School, Search, Star } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getSchools, getRegions, SCHOOL_TYPES } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Search Schools in Tanzania',
    description: 'Filter schools in Tanzania by name, region and school type using the ZevPdf Schools directory.',
    path: '/schools/search',
  }),
  robots: { index: false, follow: true },
};

function pageWindow(page: number, totalPages: number): number[] {
  const span = 5;
  let start = Math.max(1, page - Math.floor(span / 2));
  const end = Math.min(totalPages, start + span - 1);
  start = Math.max(1, end - span + 1);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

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

  const chips = [
    params.q ? { label: `“${params.q}”`, href: query({ q: '', page: '' }) } : null,
    params.region ? { label: params.region, href: query({ region: '', page: '' }) } : null,
    params.type ? { label: params.type, href: query({ type: '', page: '' }) } : null,
  ].filter(Boolean) as { label: string; href: string }[];

  const from = total === 0 ? 0 : (page - 1) * 12 + 1;
  const to = Math.min(total, page * 12);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Schools', path: '/schools' }, { name: 'Search', path: '/schools/search' }])} />

      <section className="sc-search-hero">
        <div className="sc-inner">
          <nav className="sc-crumbs" aria-label="Breadcrumb">
            <Link href="/schools">Schools</Link>
            <span aria-hidden="true">/</span>
            <span>Search</span>
          </nav>
          <h1 className="sc-search-title">Find a school</h1>
          <p className="sc-search-sub">
            {total} {total === 1 ? 'school' : 'schools'} in the directory — filter by name, region or type.
          </p>
        </div>
      </section>

      <div className="sc-inner sc-search-body">
        <form method="get" action="/schools/search" className="sc-filter-card" role="search">
          <div className="sc-filter-head">
            <h2 className="sc-filter-title">Filters</h2>
            {(chips.length > 0 || params.sort) && (
              <Link href="/schools/search" className="sc-filter-reset">
                <RotateCcw className="h-3.5 w-3.5" /> Clear all
              </Link>
            )}
          </div>

          <div className="sc-filter-grid">
            <label className="sc-filter-field sc-filter-wide">
              <span>School or area</span>
              <span className="sc-filter-control">
                <Search className="h-4 w-4" aria-hidden="true" />
                <input name="q" type="search" defaultValue={params.q} placeholder="e.g. Marian Boys or Arusha" />
              </span>
            </label>

            <label className="sc-filter-field">
              <span>Region</span>
              <span className="sc-filter-control">
                <select name="region" defaultValue={params.region || ''}>
                  <option value="">All regions</option>
                  {regions.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </span>
            </label>

            <label className="sc-filter-field">
              <span>School type</span>
              <span className="sc-filter-control">
                <select name="type" defaultValue={params.type || ''}>
                  <option value="">All types</option>
                  {SCHOOL_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </span>
            </label>

            <label className="sc-filter-field">
              <span>Sort by</span>
              <span className="sc-filter-control">
                <select name="sort" defaultValue={params.sort || ''}>
                  <option value="">Name (A–Z)</option>
                  <option value="rating">Top rated</option>
                  <option value="newest">Newest</option>
                </select>
              </span>
            </label>
          </div>

          <div className="sc-filter-actions">
            <p className="sc-filter-hint">Tip: search by school name, town or region.</p>
            <button type="submit" className="sc-filter-submit"><Search className="h-4 w-4" /> Show results</button>
          </div>
        </form>

        <div className="sc-results-bar">
          <p>
            {total === 0 ? 'No schools found' : <>Showing <strong>{from}–{to}</strong> of <strong>{total}</strong> schools</>}
          </p>
          {chips.length > 0 && (
            <ul className="sc-chips">
              {chips.map((c) => (
                <li key={c.label}>
                  <Link href={c.href}>{c.label} <span aria-hidden="true">×</span></Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length === 0 ? (
          <div className="sc-search-empty">
            <School className="h-9 w-9" aria-hidden="true" />
            <h2>No schools match these filters</h2>
            <p>Try a different spelling, a wider region, or clear the filters to browse all schools.</p>
            <Link href="/schools/search" className="sc-btn sc-btn-gold">Clear filters</Link>
          </div>
        ) : (
          <div className="sc-results-grid">
            {items.map((s) => (
              <Link key={s.id} href={`/schools/school/${s.slug}`} className="sc-result-card">
                <div className="sc-result-media">
                  {s.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.logoUrl} alt={`${s.name} logo`} loading="lazy" />
                  ) : (
                    <School className="h-8 w-8" aria-hidden="true" />
                  )}
                </div>
                <div className="sc-result-body">
                  <span className="sc-result-type">{s.type}</span>
                  <h2 className="sc-result-name">{s.name}</h2>
                  <p className="sc-result-loc"><MapPin className="h-4 w-4" aria-hidden="true" /> {s.region}{s.district ? `, ${s.district}` : ''}</p>
                  <div className="sc-result-foot">
                    {s.ratingCount > 0 ? (
                      <span className="sc-result-rating"><Star className="h-4 w-4" aria-hidden="true" /> {s.ratingAvg.toFixed(1)} <em>({s.ratingCount})</em></span>
                    ) : (
                      <span className="sc-result-norating">No ratings yet</span>
                    )}
                    <span className="sc-result-cta">View profile <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="sc-pagination" aria-label="Pagination">
            {page > 1 ? (
              <Link href={query({ page: String(page - 1) })} className="sc-page sc-page-nav">Previous</Link>
            ) : (
              <span className="sc-page sc-page-nav disabled">Previous</span>
            )}
            <div className="sc-page-numbers">
              {pageWindow(page, totalPages).map((n) => (
                <Link
                  key={n}
                  href={query({ page: String(n) })}
                  className={`sc-page${n === page ? ' current' : ''}`}
                  aria-current={n === page ? 'page' : undefined}
                >
                  {n}
                </Link>
              ))}
            </div>
            {page < totalPages ? (
              <Link href={query({ page: String(page + 1) })} className="sc-page sc-page-nav">Next</Link>
            ) : (
              <span className="sc-page sc-page-nav disabled">Next</span>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
