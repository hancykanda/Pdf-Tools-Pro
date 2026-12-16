import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { getRegionSummary, regionFromSlug, regionToSlug } from '@/lib/geo';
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
  const path = `/sw/schools/region/${regionToSlug(canonical)}`;
  return pageMetadata({
    title: `Shule ${canonical} — orodha kamili`,
    description: `Vinjari shule ${summary.total} ${canonical}, Tanzania — kwa ngazi, aina na bweni, pamoja na kiungo cha wasifu wa kila shule.`,
    path,
    locale: 'sw_TZ',
    languages: { en: `/schools/region/${regionToSlug(canonical)}`, sw: path, 'x-default': `/schools/region/${regionToSlug(canonical)}` },
  });
}

export default async function SwRegionPage({ params, searchParams }: Params) {
  const { region } = await params;
  const canonical = await regionFromSlug(region);
  if (!canonical) notFound();
  const { page } = await searchParams;
  return <SwListing region={canonical} page={page} />;
}
