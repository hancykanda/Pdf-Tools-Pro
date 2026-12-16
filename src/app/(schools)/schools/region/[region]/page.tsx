import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import {
  getLocationSchools,
  getNearbyRegions,
  getRegionSummary,
  listDistrictsInRegion,
  locationNavChips,
  parseLocationPage,
  regionFromSlug,
  regionToSlug,
} from '@/lib/geo';
import { schoolTypeSlug } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  LocationChips,
  LocationDistricts,
  LocationEmpty,
  LocationLinks,
  LocationPagination,
  LocationSchools,
} from '@/components/schools/LocationSchools';
import '../../location-pages.css';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ region: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: { params: Promise<{ region: string }> }): Promise<Metadata> {
  const { region } = await params;
  const canonical = await regionFromSlug(region);
  if (!canonical) {
    return pageMetadata({
      title: 'Region not found',
      description: 'This region could not be found in the ZevPdf schools directory.',
      path: '/schools',
    });
  }
  const summary = await getRegionSummary(canonical);
  const path = `/schools/region/${regionToSlug(canonical)}`;
  return pageMetadata({
    title: `Schools in ${canonical}`,
    description: `Browse ${summary.total} schools in ${canonical}, Tanzania — by level, type and boarding status, with links to each school profile.`,
    path,
    languages: { en: path, sw: `/sw${path}`, 'x-default': path },
  });
}

export default async function RegionLocationPage({ params, searchParams }: Params) {
  const { region } = await params;
  const canonical = await regionFromSlug(region);
  if (!canonical) notFound();

  const { page } = await searchParams;
  const currentPage = parseLocationPage(page);

  const [summary, listing, nearby] = await Promise.all([
    getRegionSummary(canonical),
    getLocationSchools({ region: canonical, page: currentPage }),
    getNearbyRegions(canonical, 6),
  ]);

  const districts = await listDistrictsInRegion(canonical);

  const basePath = `/schools/region/${regionToSlug(canonical)}`;
  const chips = locationNavChips({ region: canonical, types: summary.types, boarding: summary.boarding > 0 });
  const categories = [
    { label: 'All schools', href: '/schools' },
    ...summary.types.map((t) => ({ label: `${t.type} schools`, href: `/schools/${schoolTypeSlug(t.type)}` })),
    ...(summary.boarding > 0 ? [{ label: 'Boarding schools', href: `/schools/boarding/${regionToSlug(canonical)}` }] : []),
  ];

  const schoolWord = summary.total === 1 ? 'school' : 'schools';
  const intro =
    `${summary.total} ${schoolWord} are listed in ${canonical}` +
    (summary.boarding > 0
      ? `, including ${summary.boarding} boarding ${summary.boarding === 1 ? 'school' : 'schools'}.`
      : '.');

  return (
    <div className="loc-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: canonical, path: basePath },
        ])}
      />

      <section className="loc-hero">
        <nav className="loc-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/schools">Schools</Link>
          <span aria-hidden="true">/</span>
          <span>{canonical}</span>
        </nav>
        <h1 className="loc-title">Schools in {canonical}</h1>
        <p className="loc-intro">{intro}</p>
        <p className="loc-intro" lang="sw">
          Kiswahili: Shule {summary.total} zimeorodheshwa {canonical}
          {summary.boarding > 0 ? `, zikiwemo ${summary.boarding} za bweni` : ''}.
        </p>
        <LocationChips chips={chips} current={basePath} />
      </section>

      {summary.total === 0 ? (
        <LocationEmpty
          title={`No schools listed in ${canonical} yet`}
          body="No schools have been published for this region. New profiles are added over time — browse nearby regions or another category in the meantime."
        />
      ) : (
        <>
          <LocationSchools
            heading={`All schools in ${canonical}`}
            region={canonical}
            schools={listing.items}
            total={listing.total}
          />
          <LocationPagination basePath={basePath} page={listing.page} totalPages={listing.totalPages} />
        </>
      )}

      <LocationLinks nearby={nearby} categories={categories} />
      <LocationDistricts region={canonical} districts={districts} />
    </div>
  );
}
