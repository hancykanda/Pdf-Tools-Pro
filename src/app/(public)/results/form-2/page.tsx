import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { CvAdSlot } from '@/components/cv/CvAdSlot';

export const revalidate = 3600;
const EXAM_YEAR = 2025;

export const metadata: Metadata = pageMetadata({
  title: 'Form 2 (Kidato cha Pili) NECTA Results 2025 by Region',
  description: 'Browse NECTA Form 2 (Kidato cha Pili) 2025 results by region, district and school in Tanzania.',
  path: '/results/form-2',
  languages: { en: '/results/form-2?lang=en', sw: '/results/form-2?lang=sw', 'x-default': '/results/form-2' },
});

export default async function Form2Page() {
  const regions = await prisma.nectaResultForm2.groupBy({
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
        { name: 'Form 2', path: '/results/form-2' },
      ])} />
      <h1 className="text-3xl font-bold text-brand-dark">Form 2 Results 2025</h1>
      <p className="text-gray-600">Kidato cha Pili results by region — select a region to browse districts and schools.</p>
      <CvAdSlot format="responsive" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {regions.map((r) => (
          <Link key={r.regionCode} href={`/results/form-2/${r.regionCode.toLowerCase()}`} className="Card group hover:shadow-lg">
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
