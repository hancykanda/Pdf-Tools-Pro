import Link from 'next/link';
import {
  districtToSlug,
  getLocationSchools,
  getNearbyRegions,
  getRegionSummary,
  listDistrictsInRegion,
  parseLocationPage,
  regionToSlug,
} from '@/lib/geo';
import { schoolTypeSlug } from '@/lib/schools';
import { schoolTypeSw, sw } from '@/lib/sw';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  LocationDistricts,
  LocationLinks,
  LocationPagination,
  LocationSchools,
} from '@/components/schools/LocationSchools';

/**
 * Shared renderer for the Swahili location pages (`/sw/schools/region/*`,
 * `/sw/schools/[type]/[region]`, `/sw/schools/boarding/[region]`).
 * Only interface chrome is translated; published facts are shown as-is.
 */
export async function SwListing({
  region,
  district,
  type,
  boarding = false,
  page,
}: {
  region: string;
  district?: string;
  type?: string;
  boarding?: boolean;
  page?: string;
}) {
  const currentPage = parseLocationPage(page);

  const [summary, listing, nearby, districts] = await Promise.all([
    getRegionSummary(region, type),
    getLocationSchools({ region, district, type, boarding, page: currentPage }),
    getNearbyRegions(region, 6),
    listDistrictsInRegion(region),
  ]);

  const rs = regionToSlug(region);
  const ds = district ? districtToSlug(district) : null;
  const typeLabel = type ? schoolTypeSw(type) : undefined;
  const basePath = boarding
    ? `/sw/schools/boarding/${rs}`
    : type
      ? `/sw/schools/${schoolTypeSlug(type)}/${rs}`
      : ds
        ? `/sw/schools/region/${rs}/${ds}`
        : `/sw/schools/region/${rs}`;

  const crumbLabel = boarding
    ? `${schoolTypeSw('Boarding')} — ${region}`
    : typeLabel
      ? `${typeLabel} — ${region}`
      : district
        ? `${district}, ${region}`
        : region;
  const h1 = typeLabel
    ? `${typeLabel} ${region}`
    : boarding
      ? `${schoolTypeSw('Boarding')} ${region}`
      : district
        ? `Shule ${district}, ${region}`
        : sw.schoolsInRegion(region);

  const categories: { label: string; href: string }[] = [
    { label: `Shule zote ${region}`, href: `/sw/schools/region/${rs}` },
    ...summary.types.map((t) => ({ label: schoolTypeSw(t.type), href: `/sw/schools/${schoolTypeSlug(t.type)}/${rs}` })),
    ...(summary.boarding > 0 ? [{ label: schoolTypeSw('Boarding'), href: `/sw/schools/boarding/${rs}` }] : []),
  ];

  return (
    <div className="loc-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Shule', path: '/sw/schools/region' },
          { name: crumbLabel, path: basePath },
        ])}
      />

      <section className="loc-hero">
        <nav className="loc-crumbs" aria-label="Breadcrumb">
          <Link href="/sw/schools/region">Shule</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/sw/schools/region/${rs}`}>{region}</Link>
          {ds && (<><span aria-hidden="true">/</span><span>{district}</span></>)}
          {typeLabel && (<><span aria-hidden="true">/</span><span>{typeLabel}</span></>)}
          {boarding && (<><span aria-hidden="true">/</span><span>{schoolTypeSw('Boarding')}</span></>)}
        </nav>
        <h1 className="loc-title">{h1}</h1>
        <p className="loc-intro">
          Shule {listing.total} zimeorodheshwa {district ? `${district}, ` : ''}{region}
          {typeLabel ? ` — ${typeLabel.toLowerCase()}` : ''}
          {boarding ? ' za bweni' : ''}. Chagua shule kuona ada, matokeo ya NECTA, bweni na mawasiliano.
        </p>
      </section>

      {listing.total === 0 ? (
        <div className="loc-empty">
          <h2>{sw.noSchoolsTitle(region)}</h2>
          <p>{sw.noSchoolsBody}</p>
          <Link href="/sw/schools/region" className="loc-page-btn">{sw.browseAll}</Link>
        </div>
      ) : (
        <>
          <LocationSchools
            heading={typeLabel ? `${typeLabel} ${region}` : district ? `Shule ${district}` : sw.allSchoolsIn(region)}
            region={region}
            typeLabel={typeLabel}
            schools={listing.items}
            total={listing.total}
            lang="sw"
          />
          <LocationPagination basePath={basePath} page={listing.page} totalPages={listing.totalPages} lang="sw" />
        </>
      )}

      <LocationLinks nearby={nearby} categories={categories} lang="sw" regionBase="/sw/schools/region" />
      {!type && !boarding && !district && (
        <LocationDistricts region={region} districts={districts} lang="sw" regionBase="/sw/schools/region" />
      )}
    </div>
  );
}
