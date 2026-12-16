import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, MapPin, School, Star } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';
import { getSchools, typeFromSlug } from '@/lib/schools';
import { schoolTypeSw } from '@/lib/sw';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';

export const dynamic = undefined;

type Params = { params: Promise<{ type: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { type: slug } = await params;
  const type = typeFromSlug(slug);
  if (!type) {
    return pageMetadata({ title: 'Aina haipatikani', description: 'Aina hii ya shule haipatikani.', path: '/sw/schools' });
  }
  const label = schoolTypeSw(type);
  return pageMetadata({
    title: `${label} Tanzania — orodha`,
    description: `Vinjari ${label.toLowerCase()} Tanzania kwa mkoa na eneo katika orodha ya shule ya ZevPdf.`,
    path: `/sw/schools/${slug}`,
    locale: 'sw_TZ',
    languages: { en: `/schools/${slug}`, sw: `/sw/schools/${slug}`, 'x-default': `/schools/${slug}` },
  });
}

export default async function SwSchoolTypePage({ params, searchParams }: Params) {
  const { type: slug } = await params;
  const type = typeFromSlug(slug);
  if (!type) notFound();
  const { page: p } = await searchParams;
  const { items, total, page, totalPages } = await getSchools({ type, page: p ? Number(p) : 1 });
  const label = schoolTypeSw(type);

  return (
    <>
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Shule', path: '/sw/schools' }, { name: label, path: `/sw/schools/${slug}` }])} />

      <section className="sc-search-hero">
        <div className="sc-inner">
          <nav className="sc-crumbs" aria-label="Breadcrumb">
            <Link href="/sw/schools">Shule</Link>
            <span aria-hidden="true">/</span>
            <span>{label}</span>
          </nav>
          <h1 className="sc-search-title">{label} Tanzania</h1>
          <p className="sc-search-sub">Shule {total} zimeorodheshwa katika aina hii.</p>
        </div>
      </section>

      <div className="sc-inner sc-search-body">
        {items.length === 0 ? (
          <div className="sc-search-empty">
            <School className="h-9 w-9" aria-hidden="true" />
            <h2>Hakuna shule za aina hii bado</h2>
            <p>Wasifu mpya huongezwa mara kwa mara. Kwa sasa vinjari shule zote au aina nyingine.</p>
            <Link href="/sw/schools" className="sc-btn sc-btn-gold">Vinjari shule zote</Link>
          </div>
        ) : (
          <div className="sc-results-grid">
            {items.map((s) => (
              <Link key={s.id} href={`/schools/school/${s.slug}`} className="sc-result-card">
                <div className="sc-result-media">
                  {s.logoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.logoUrl} alt={`Nembo ya ${s.name}`} loading="lazy" />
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
                      <span className="sc-result-norating">Hakuna tathmini bado</span>
                    )}
                    <span className="sc-result-cta">Ona wasifu <ArrowRight className="h-4 w-4" aria-hidden="true" /></span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <nav className="sc-pagination" aria-label="Pagination">
            {page > 1 ? (
              <Link href={`/sw/schools/${slug}?page=${page - 1}`} className="sc-page sc-page-nav">Nyuma</Link>
            ) : (
              <span className="sc-page sc-page-nav disabled">Nyuma</span>
            )}
            <span className="sc-page current" aria-current="page">{page} / {totalPages}</span>
            {page < totalPages ? (
              <Link href={`/sw/schools/${slug}?page=${page + 1}`} className="sc-page sc-page-nav">Mbele</Link>
            ) : (
              <span className="sc-page sc-page-nav disabled">Mbele</span>
            )}
          </nav>
        )}
      </div>
    </>
  );
}
