import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { getRegionSummary, regionFromSlug, regionToSlug } from '@/lib/geo';
import { schoolTypeSw } from '@/lib/sw';
import { SwListing } from '@/components/schools/SwListing';
import '../../../../schools/location-pages.css';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ region: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: { params: Promise<{ region: string }> }): Promise<Metadata> {
  const { region } = await params;
  const canonical = await regionFromSlug(region);
  if (!canonical) {
    return pageMetadata({ title: 'Mkoa haupatikani', description: 'Mkoa huu haupatikani katika orodha ya shule ya ZevPdf.', path: '/sw/schools/region' });
  }
  const summary = await getRegionSummary(canonical);
  const path = `/sw/schools/boarding/${regionToSlug(canonical)}`;
  const enPath = `/schools/boarding/${regionToSlug(canonical)}`;
  return pageMetadata({
    title: `${schoolTypeSw('Boarding')} ${canonical} — shule za bweni`,
    description: `Shule ${summary.boarding} za bweni ${canonical}, Tanzania — wasifu, ada na matokeo ya NECTA yaliyochapishwa.`,
    path,
    locale: 'sw_TZ',
    languages: { en: enPath, sw: path, 'x-default': enPath },
  });
}

export default async function SwBoardingPage({ params, searchParams }: Params) {
  const { region } = await params;
  const canonical = await regionFromSlug(region);
  if (!canonical) notFound();
  const { page } = await searchParams;
  return <SwListing region={canonical} boarding page={page} />;
}
