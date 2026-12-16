import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import {
  getLocationSchools,
  getNearbyRegions,
  getRegionSummary,
  locationNavChips,
  parseLocationPage,
  regionFromSlug,
  regionToSlug,
  typeFromSlug,
} from '@/lib/geo';
import { schoolTypeSlug } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  LocationChips,
  LocationEmpty,
  LocationLinks,
  LocationPagination,
  LocationSchools,
} from '@/components/schools/LocationSchools';
import '../../location-pages.css';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ type: string; region: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ type: string; region: string }> }): Promise<Metadata> {
  const { type: typeSlug, region } = await params;
  const type = typeFromSlug(typeSlug);
  const canonical = type ? await regionFromSlug(region) : null;
  if (!type || !canonical) {
    return pageMetadata({
      title: 'Page not found',
      description: 'This school category or region could not be found in the ZevPdf schools directory.',
      path: '/schools',
    });
  }
  const summary = await getRegionSummary(canonical, type);
  const path = `/schools/${schoolTypeSlug(type)}/${regionToSlug(canonical)}`;
  return pageMetadata({
    title: `${type} schools in ${canonical}`,
    description: `Browse ${summary.total} ${type.toLowerCase()} schools in ${canonical}, Tanzania, with locations, fees and published parent ratings.`,
    path,
    languages: { en: path, sw: `/sw${path}`, 'x-default': path },
  });
}

export default async function TypeRegionLocationPage({ params, searchParams }: Params) {
  const { type: typeSlug, region } = await params;
  const type = typeFromSlug(typeSlug);
  if (!type) notFound();
  const canonical = await regionFromSlug(region);
  if (!canonical) notFound();

  const { page } = await searchParams;
  const currentPage = parseLocationPage(page);

  const [typeSummary, regionSummary, listing, nearby] = await Promise.all([
    getRegionSummary(canonical, type),
    getRegionSummary(canonical),
    getLocationSchools({ region: canonical, type, page: currentPage }),
    getNearbyRegions(canonical, 6),
  ]);

  const basePath = `/schools/${schoolTypeSlug(type)}/${regionToSlug(canonical)}`;
  const chips = locationNavChips({
    region: canonical,
    types: regionSummary.types,
    boarding: regionSummary.boarding > 0,
  });
  const categories = [
    { label: 'All schools', href: '/schools' },
    ...regionSummary.types.map((t) => ({ label: `${t.type} schools`, href: `/schools/${schoolTypeSlug(t.type)}` })),
    ...(regionSummary.boarding > 0
      ? [{ label: 'Boarding schools', href: `/schools/boarding/${regionToSlug(canonical)}` }]
      : []),
  ];

  const schoolWord = typeSummary.total === 1 ? 'school' : 'schools';
  const intro =
    `${typeSummary.total} ${type.toLowerCase()} ${schoolWord} are listed in ${canonical}` +
    (typeSummary.boarding > 0
      ? `, including ${typeSummary.boarding} boarding ${typeSummary.boarding === 1 ? 'school' : 'schools'}.`
      : '.');

  return (
    <div className="loc-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: canonical, path: `/schools/region/${regionToSlug(canonical)}` },
          { name: type, path: basePath },
        ])}
      />

      <section className="loc-hero">
        <nav className="loc-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/schools">Schools</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/schools/region/${regionToSlug(canonical)}`}>{canonical}</Link>
          <span aria-hidden="true">/</span>
          <span>{type}</span>
        </nav>
        <h1 className="loc-title">{type} schools in {canonical}</h1>
        <p className="loc-intro">{intro}</p>
        <p className="loc-intro" lang="sw">
          Kiswahili: Shule za aina ya {type} zilizoorodheshwa {canonical} ni {typeSummary.total}.
        </p>
        <LocationChips chips={chips} current={basePath} />
      </section>

      {typeSummary.total === 0 ? (
        <LocationEmpty
          title={`No ${type.toLowerCase()} schools listed in ${canonical} yet`}
          body={`No ${type.toLowerCase()} schools have been published for this region. New profiles are added over time — try another category or browse nearby regions.`}
        />
      ) : (
        <>
          <LocationSchools
            heading={`${type} schools in ${canonical}`}
            region={canonical}
            typeLabel={type}
            schools={listing.items}
            total={listing.total}
          />
          <LocationPagination basePath={basePath} page={listing.page} totalPages={listing.totalPages} />
        </>
      )}

      <LocationLinks nearby={nearby} categories={categories} />
    </div>
  );
}
