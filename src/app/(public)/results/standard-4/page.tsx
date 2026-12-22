import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CvAdSlot } from '@/components/cv/CvAdSlot';

export const revalidate = 3600;
const EXAM_YEAR = 2025;

export const metadata: Metadata = pageMetadata({
  title: 'Standard 4 (Darasa la Nne) NECTA Results 2025 by Region',
  description: 'Browse NECTA Standard 4 (Darasa la Nne) 2025 results by region, district and school in Tanzania.',
  path: '/results/standard-4',
  languages: { en: '/results/standard-4?lang=en', sw: '/results/standard-4?lang=sw', 'x-default': '/results/standard-4' },
});

export default async function Standard4Page() {
  const regions = await prisma.nectaResultStandard4.groupBy({
    by: ['regionCode', 'regionName'],
    where: { examYear: EXAM_YEAR },
    _count: { regionCode: true },
    orderBy: { regionName: 'asc' },
  });
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd data={breadcrumbJsonLd([
        { name: 'Home', path: '/' },
        { name: 'Results', path: '/results' },
        { name: 'Standard 4', path: '/results/standard-4' },
      ])} />
      <h1 className="text-3xl font-bold text-brand-dark">Standard 4 Results 2025</h1>
      <p className="text-gray-600">Darasa la Nne (SFNA) results by region — select a region to browse districts and schools.</p>
      <CvAdSlot format="responsive" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {regions.map((r) => (
          <Link key={r.regionCode} href={`/results/standard-4/${r.regionCode.toLowerCase()}`} className="Card group hover:shadow-lg">
            <div className="p-5">
              <h3 className="font-semibold text-lg">{r.regionName}</h3>
              <p className="mt-1 text-sm text-gray-500">{r._count.regionCode} schools</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
