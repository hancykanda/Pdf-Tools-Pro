import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MapPin, School, Star } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getSchools, typeFromSlug } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';

export const dynamic = undefined;

type Params = { params: Promise<{ type: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { type: slug } = await params;
  const type = typeFromSlug(slug);
  if (!type) return pageMetadata({ title: 'Schools not found', description: 'This school category could not be found.', path: '/schools' });
  return pageMetadata({
    title: `${type} Schools in Tanzania`,
    description: `Browse ${type} schools in Tanzania by region and location on the ZevPdf Schools directory.`,
    path: `/schools/${slug}`,
    languages: { en: `/schools/${slug}`, sw: `/sw/schools/${slug}`, 'x-default': `/schools/${slug}` },
  });
}

export default async function SchoolTypePage({ params, searchParams }: Params) {
  const { type: slug } = await params;
  const type = typeFromSlug(slug);
  if (!type) notFound();
  const { page: p } = await searchParams;
  const { items, total, page, totalPages } = await getSchools({ type, page: p ? Number(p) : 1 });

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Schools', path: '/schools' }, { name: type, path: `/schools/${slug}` }])} />

      <section className="sc-search-hero">
        <div className="sc-inner">
          <nav className="sc-crumbs" aria-label="Breadcrumb">
            <Link href="/schools">Schools</Link>
            <span aria-hidden="true">/</span>
            <span>{type}</span>
          </nav>
          <h1 className="sc-search-title">{type} schools in Tanzania</h1>
          <p className="sc-search-sub">{total} {total === 1 ? 'school' : 'schools'} listed in this category.</p>
        </div>
      </section>

      <div className="sc-inner sc-search-body">
        {items.length === 0 ? (
          <div className="sc-search-empty">
            <School className="h-9 w-9" aria-hidden="true" />
            <h2>No {type.toLowerCase()} schools yet</h2>
            <p>New profiles are added regularly. Browse all schools or try a different category in the meantime.</p>
            <Link href="/schools" className="sc-btn sc-btn-gold">Browse all schools</Link>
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
              <Link href={`/schools/${slug}?page=${page - 1}`} className="sc-page sc-page-nav">Previous</Link>
            ) : (
              <span className="sc-page sc-page-nav disabled">Previous</span>
            )}
            <span className="sc-page current" aria-current="page">{page} / {totalPages}</span>
            {page < totalPages ? (
              <Link href={`/schools/${slug}?page=${page + 1}`} className="sc-page sc-page-nav">Next</Link>
            ) : (
              <span className="sc-page sc-page-nav disabled">Next</span>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
