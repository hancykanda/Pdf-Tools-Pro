import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { CvAdSlot } from '@/components/cv/CvAdSlot';

export const revalidate = 3600;
const EXAM_YEAR = 2025;
type Props = { params: Promise<{ regionSlug: string }> };

export async function generateStaticParams() {
  const regions = await prisma.nectaResultStandard4.groupBy({ by: ['regionCode'], where: { examYear: EXAM_YEAR } });
  return regions.map((r) => ({ regionSlug: r.regionCode.toLowerCase() }));
}

export async function generateMetadata({ params }: Props) {
  const { regionSlug } = await params;
  const region = await prisma.nectaResultStandard4.findFirst({ where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase() }, select: { regionName: true } });
  if (!region) return { title: 'Region not found' };
  return { title: `Standard 4 Results 2025 — ${region.regionName}`, description: `Standard 4 (Darasa la Nne) results for ${region.regionName} region. View districts and schools.` };
}

export default async function RegionPage({ params }: Props) {
  const { regionSlug } = await params;
  const region = await prisma.nectaResultStandard4.findFirst({ where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase() }, select: { regionName: true } });
  if (!region) notFound();

  const districts = await prisma.nectaResultStandard4.groupBy({
    by: ['districtCode', 'districtName'],
    where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase() },
    _count: { districtCode: true },
    orderBy: { districtName: 'asc' },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-brand-dark">Standard 4 Results — {region.regionName}</h1>
      <p className="text-gray-600">Select a district to view schools and results.</p>
      <CvAdSlot format="responsive" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {districts.map((d) => (
          <Link key={d.districtCode} href={`/results/standard-4/${regionSlug}/${d.districtCode.toLowerCase()}`} className="Card group hover:shadow-lg transition-shadow">
            <div className="p-5">
              <h3 className="font-semibold text-lg">{d.districtName}</h3>
              <p className="mt-1 text-sm text-gray-500">{d._count.districtCode} schools</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
