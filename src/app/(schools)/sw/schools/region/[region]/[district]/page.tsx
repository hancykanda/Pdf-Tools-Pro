import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { districtFromSlug, districtToSlug, getLocationSchools, regionFromSlug, regionToSlug } from '@/lib/geo';
import { SwListing } from '@/components/schools/SwListing';
import '../../../../../schools/location-pages.css';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ region: string; district: string }>;
  searchParams: Promise<{ page?: string }>;
};

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { region, district } = await params;
  const canonicalRegion = await regionFromSlug(region);
  if (!canonicalRegion) {
    return pageMetadata({ title: 'Mkoa haupatikani', description: 'Mkoa huu haupatikani.', path: '/sw/schools/region' });
  }
  const canonicalDistrict = await districtFromSlug(canonicalRegion, district);
  if (!canonicalDistrict) {
    const path = `/sw/schools/region/${regionToSlug(canonicalRegion)}`;
    return pageMetadata({ title: `Shule ${canonicalRegion}`, description: `Vinjari shule ${canonicalRegion}, Tanzania.`, path, locale: 'sw_TZ' });
  }
  const listing = await getLocationSchools({ region: canonicalRegion, district: canonicalDistrict });
  const enPath = `/schools/region/${regionToSlug(canonicalRegion)}/${districtToSlug(canonicalDistrict)}`;
  const path = `/sw${enPath}`;
  return pageMetadata({
    title: `Shule ${canonicalDistrict}, ${canonicalRegion}`,
    description: `Shule ${listing.total} wilaya ya ${canonicalDistrict}, ${canonicalRegion} — wasifu, ada na matokeo ya NECTA yaliyochapishwa.`,
    path,
    locale: 'sw_TZ',
    languages: { en: enPath, sw: path, 'x-default': enPath },
  });
}

export default async function SwDistrictPage({ params, searchParams }: Params) {
  const { region, district } = await params;
  const canonicalRegion = await regionFromSlug(region);
  if (!canonicalRegion) notFound();
  const canonicalDistrict = await districtFromSlug(canonicalRegion, district);
  if (!canonicalDistrict) notFound();
  const { page } = await searchParams;
  return <SwListing region={canonicalRegion} district={canonicalDistrict} page={page} />;
}
