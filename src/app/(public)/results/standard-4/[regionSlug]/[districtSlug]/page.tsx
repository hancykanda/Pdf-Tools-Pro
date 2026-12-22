import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { CvAdSlot } from '@/components/cv/CvAdSlot';

export const revalidate = 3600;
const EXAM_YEAR = 2025;
type Props = { params: Promise<{ regionSlug: string; districtSlug: string }> };

export async function generateStaticParams() {
  const districts = await prisma.nectaResultStandard4.groupBy({ by: ['regionCode', 'districtCode'], where: { examYear: EXAM_YEAR } });
  return districts.map((d) => ({ regionSlug: d.regionCode.toLowerCase(), districtSlug: d.districtCode.toLowerCase() }));
}

export async function generateMetadata({ params }: Props) {
  const { regionSlug, districtSlug } = await params;
  const region = await prisma.nectaResultStandard4.findFirst({ where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase() }, select: { regionName: true } });
  const district = await prisma.nectaResultStandard4.findFirst({ where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase(), districtCode: districtSlug.toUpperCase() }, select: { districtName: true } });
  if (!region || !district) return { title: 'Not found' };
  return { title: `Standard 4 Results 2025 — ${district.districtName}, ${region.regionName}`, description: `Standard 4 results for ${district.districtName} District, ${region.regionName} Region.` };
}

export default async function DistrictPage({ params }: Props) {
  const { regionSlug, districtSlug } = await params;
  const region = await prisma.nectaResultStandard4.findFirst({ where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase() }, select: { regionName: true } });
  if (!region) notFound();
  const district = await prisma.nectaResultStandard4.findFirst({ where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase(), districtCode: districtSlug.toUpperCase() }, select: { districtName: true } });
  if (!district) notFound();

  const schools = await prisma.nectaResultStandard4.groupBy({
    by: ['schoolCode', 'schoolName'],
    where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase(), districtCode: districtSlug.toUpperCase() },
    _count: { schoolCode: true },
    _avg: { points: true },
    orderBy: { schoolName: 'asc' },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-bold text-brand-dark">Standard 4 Results — {district.districtName}, {region.regionName}</h1>
      <p className="text-gray-600">{schools.length} schools in this district.</p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {schools.map((s) => (
          <Link key={s.schoolCode} href={`/results/standard-4/${regionSlug}/${districtSlug}/${s.schoolCode.toLowerCase()}`} className="Card group hover:shadow-lg transition-shadow">
            <div className="p-4">
              <h3 className="font-semibold text-lg">{s.schoolName}</h3>
              <p className="mt-1 text-sm text-gray-500">{s._avg.points ? Math.round(s._avg.points) : '—'} avg points · {s._count.schoolCode} students</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
