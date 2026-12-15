import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import {
  bestTypeLabel,
  getBestSchools,
  getNearbyRegions,
  getRegionSummary,
  locationNavChips,
  parseLocationPage,
  regionFromSlug,
  regionToSlug,
  typeFromSlug,
  LOCATION_PAGE_SIZE,
} from '@/lib/geo';
import { schoolTypeSlug } from '@/lib/schools';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  BestNote,
  LocationChips,
  LocationEmpty,
  LocationLinks,
  LocationPagination,
  LocationSchools,
} from '@/components/schools/LocationSchools';
import '../../../location-pages.css';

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
  const label = bestTypeLabel(type);
  return pageMetadata({
    title: `Best ${label} schools in ${canonical}`,
    description: `The best ${label} schools in ${canonical}, Tanzania, ranked only from published parent ratings and NECTA results. No paid placement.`,
    path: `/schools/best/${schoolTypeSlug(type)}/${regionToSlug(canonical)}`,
  });
}

export default async function BestTypeRegionPage({ params, searchParams }: Params) {
  const { type: typeSlug, region } = await params;
  const type = typeFromSlug(typeSlug);
  if (!type) notFound();
  const canonical = await regionFromSlug(region);
  if (!canonical) notFound();

  const { page } = await searchParams;
  const currentPage = parseLocationPage(page);

  const [best, regionSummary, nearby] = await Promise.all([
    getBestSchools({ region: canonical, type, limit: 400 }),
    getRegionSummary(canonical),
    getNearbyRegions(canonical, 6),
  ]);

  const label = bestTypeLabel(type);
  const basePath = `/schools/best/${schoolTypeSlug(type)}/${regionToSlug(canonical)}`;
  const totalPages = Math.max(1, Math.ceil(best.total / LOCATION_PAGE_SIZE));
  const pageItems = best.items.slice((currentPage - 1) * LOCATION_PAGE_SIZE, currentPage * LOCATION_PAGE_SIZE);

  const chips = locationNavChips({
    region: canonical,
    types: regionSummary.types,
    boarding: regionSummary.boarding > 0,
  });
  const categories = [
    { label: 'All schools', href: '/schools' },
    ...regionSummary.types.map((t) => ({ label: `${t.type} schools`, href: `/schools/${schoolTypeSlug(t.type)}` })),
    { label: `All schools in ${canonical}`, href: `/schools/region/${regionToSlug(canonical)}` },
  ];

  const intro =
    `These ${label} schools in ${canonical} are the ones with published parent ratings or NECTA results.` +
    ' Ranking uses only that published data — no paid placement.';

  return (
    <div className="loc-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: canonical, path: `/schools/region/${regionToSlug(canonical)}` },
          { name: `Best ${label}`, path: basePath },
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
          <span>Best {label}</span>
        </nav>
        <h1 className="loc-title">Best {label} schools in {canonical}</h1>
        <p className="loc-intro">{intro}</p>
        <p className="loc-intro" lang="sw">
          Kiswahili: Shule bora za {label} {canonical} zimepangwa kwa hakiki za wazazi na matokeo ya NECTA.
        </p>
        <LocationChips chips={chips} current={basePath} />
      </section>

      <BestNote />

      {best.total === 0 ? (
        <LocationEmpty
          title={`No ranked ${label} schools in ${canonical} yet`}
          body={`No ${label} schools in ${canonical} have a published parent rating or NECTA result yet, so there is nothing to rank honestly. Browse all schools in ${canonical} or nearby regions.`}
        />
      ) : (
        <>
          <LocationSchools
            heading={`Top ${label} schools in ${canonical}`}
            region={canonical}
            typeLabel={type}
            schools={pageItems}
            total={best.total}
            bestReasonKey="reason"
          />
          <LocationPagination basePath={basePath} page={currentPage} totalPages={totalPages} />
        </>
      )}

      <LocationLinks nearby={nearby} categories={categories} />
    </div>
  );
}
