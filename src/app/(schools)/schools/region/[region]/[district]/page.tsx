import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import {
  districtFromSlug,
  districtToSlug,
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
import '../../../location-pages.css';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ region: string; district: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: { params: Promise<{ region: string; district: string }> }): Promise<Metadata> {
  const { region, district } = await params;
  const canonicalRegion = await regionFromSlug(region);
  if (!canonicalRegion) {
    return pageMetadata({
      title: 'Region not found',
      description: 'This region could not be found in the ZevPdf schools directory.',
      path: '/schools',
    });
  }
  const canonicalDistrict = await districtFromSlug(canonicalRegion, district);
  const path = canonicalDistrict
    ? `/schools/region/${regionToSlug(canonicalRegion)}/${districtToSlug(canonicalDistrict)}`
    : `/schools/region/${regionToSlug(canonicalRegion)}`;
  if (!canonicalDistrict) {
    return pageMetadata({
      title: `Schools in ${canonicalRegion}`,
      description: `Browse schools in ${canonicalRegion}, Tanzania.`,
      path,
    });
  }
  const listing = await getLocationSchools({ region: canonicalRegion, district: canonicalDistrict });
  return pageMetadata({
    title: `Schools in ${canonicalDistrict}, ${canonicalRegion}`,
    description: `Browse ${listing.total} schools in ${canonicalDistrict} district, ${canonicalRegion} — with profiles, fees and NECTA results where published.`,
    path,
  });
}

export default async function DistrictLocationPage({ params, searchParams }: Params) {
  const { region, district } = await params;
  const canonicalRegion = await regionFromSlug(region);
  if (!canonicalRegion) notFound();
  const canonicalDistrict = await districtFromSlug(canonicalRegion, district);
  if (!canonicalDistrict) notFound();

  const { page } = await searchParams;
  const currentPage = parseLocationPage(page);

  const [summary, listing, nearby] = await Promise.all([
    getRegionSummary(canonicalRegion),
    getLocationSchools({ region: canonicalRegion, district: canonicalDistrict, page: currentPage }),
    getNearbyRegions(canonicalRegion, 6),
  ]);

  const regionSlug = regionToSlug(canonicalRegion);
  const districtSlug = districtToSlug(canonicalDistrict);
  const basePath = `/schools/region/${regionSlug}/${districtSlug}`;
  const chips = locationNavChips({ region: canonicalRegion, types: summary.types, boarding: summary.boarding > 0 });
  const categories = [
    { label: `All schools in ${canonicalRegion}`, href: `/schools/region/${regionSlug}` },
    ...summary.types.map((t) => ({ label: `${t.type} schools`, href: `/schools/${schoolTypeSlug(t.type)}` })),
  ];

  const schoolWord = listing.total === 1 ? 'school' : 'schools';

  return (
    <div className="loc-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: canonicalRegion, path: `/schools/region/${regionSlug}` },
          { name: canonicalDistrict, path: basePath },
        ])}
      />

      <section className="loc-hero">
        <nav className="loc-crumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link href="/schools">Schools</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/schools/region/${regionSlug}`}>{canonicalRegion}</Link>
          <span aria-hidden="true">/</span>
          <span>{canonicalDistrict}</span>
        </nav>
        <h1 className="loc-title">Schools in {canonicalDistrict}, {canonicalRegion}</h1>
        <p className="loc-intro">
          {listing.total} {schoolWord} {listing.total === 1 ? 'is' : 'are'} listed in {canonicalDistrict} district, {canonicalRegion}.
        </p>
        <p className="loc-intro" lang="sw">
          Kiswahili: Shule {listing.total} zimeorodheshwa wilaya ya {canonicalDistrict}, {canonicalRegion}.
        </p>
        <LocationChips chips={chips} current={basePath} />
      </section>

      {listing.total === 0 ? (
        <LocationEmpty
          title={`No schools listed in ${canonicalDistrict} yet`}
          body="No schools have been published for this district. New profiles are added over time — browse the whole region or another category in the meantime."
        />
      ) : (
        <>
          <LocationSchools
            heading={`All schools in ${canonicalDistrict}`}
            region={canonicalRegion}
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
