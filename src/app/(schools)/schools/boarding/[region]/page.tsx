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
  const path = `/schools/boarding/${regionToSlug(canonical)}`;
  return pageMetadata({
    title: `Boarding schools in ${canonical}`,
    description: `Browse ${summary.boarding} boarding schools in ${canonical}, Tanzania, with locations, fees and published parent ratings.`,
    path,
    languages: { en: path, sw: `/sw${path}`, 'x-default': path },
  });
}

export default async function BoardingRegionLocationPage({ params, searchParams }: Params) {
  const { region } = await params;
  const canonical = await regionFromSlug(region);
  if (!canonical) notFound();

  const { page } = await searchParams;
  const currentPage = parseLocationPage(page);

  const [summary, listing, nearby] = await Promise.all([
    getRegionSummary(canonical),
    getLocationSchools({ region: canonical, boarding: true, page: currentPage }),
    getNearbyRegions(canonical, 6),
  ]);

  const basePath = `/schools/boarding/${regionToSlug(canonical)}`;
  const chips = locationNavChips({ region: canonical, types: summary.types, boarding: summary.boarding > 0 });
  const categories = [
    { label: 'All schools', href: '/schools' },
    ...summary.types.map((t) => ({ label: `${t.type} schools`, href: `/schools/${schoolTypeSlug(t.type)}` })),
    { label: `All schools in ${canonical}`, href: `/schools/region/${regionToSlug(canonical)}` },
  ];

  const boardingWord = summary.boarding === 1 ? 'school' : 'schools';
  const intro = `${summary.boarding} boarding ${boardingWord} are listed in ${canonical}, Tanzania.`;

  return (
    <div className="loc-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: canonical, path: `/schools/region/${regionToSlug(canonical)}` },
          { name: 'Boarding', path: basePath },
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
          <span>Boarding</span>
        </nav>
        <h1 className="loc-title">Boarding schools in {canonical}</h1>
        <p className="loc-intro">{intro}</p>
        <p className="loc-intro" lang="sw">
          Kiswahili: Shule za bweni zilizoorodheshwa {canonical} ni {summary.boarding}.
        </p>
        <LocationChips chips={chips} current={basePath} />
      </section>

      {summary.boarding === 0 ? (
        <LocationEmpty
          title={`No boarding schools listed in ${canonical} yet`}
          body={`No boarding schools have been published for this region. New profiles are added over time — browse all schools in ${canonical} or nearby regions.`}
        />
      ) : (
        <>
          <LocationSchools
            heading={`Boarding schools in ${canonical}`}
            region={canonical}
            typeLabel="Boarding"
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
