import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { getRegionSummary, regionFromSlug, regionToSlug, typeFromSlug } from '@/lib/geo';
import { schoolTypeSlug } from '@/lib/schools';
import { schoolTypeSw } from '@/lib/sw';
import { SwListing } from '@/components/schools/SwListing';
import '../../../../schools/location-pages.css';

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
      title: 'Ukurasa haupatikani',
      description: 'Aina hii ya shule au mkoa haupatikani katika orodha ya shule ya ZevPdf.',
      path: '/sw/schools/region',
    });
  }
  const summary = await getRegionSummary(canonical, type);
  const path = `/sw/schools/${schoolTypeSlug(type)}/${regionToSlug(canonical)}`;
  const enPath = `/schools/${schoolTypeSlug(type)}/${regionToSlug(canonical)}`;
  return pageMetadata({
    title: `Shule za ${schoolTypeSw(type).toLowerCase()} ${canonical} — Orodha Kamili`,
    description: `Vinjari ${schoolTypeSw(type).toLowerCase()} ${summary.total} ${canonical}, Tanzania — wasifu, ada na matokeo ya NECTA yaliyochapishwa.`,
    path,
    locale: 'sw_TZ',
    languages: { en: enPath, sw: path, 'x-default': enPath },
  });
}

export default async function SwTypeRegionPage({ params, searchParams }: Params) {
  const { type: typeSlug, region } = await params;
  const type = typeFromSlug(typeSlug);
  const canonical = type ? await regionFromSlug(region) : null;
  if (!type || !canonical) notFound();
  const { page } = await searchParams;
  return <SwListing region={canonical} type={type} page={page} />;
}
