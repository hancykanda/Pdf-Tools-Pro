import { pageMetadata } from '@/lib/seo';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';
import { Card } from '@/components/ui/card';

export const revalidate = 60;
const EXAM_YEAR = 2025;
type Props = { params: Promise<{ regionSlug: string; districtSlug: string; schoolSlug: string }>; searchParams: Promise<{ division?: string; gender?: string }> };

export async function generateStaticParams() {
  const schools = await prisma.nectaResultStandard4.groupBy({ by: ['regionCode', 'districtCode', 'schoolCode'], where: { examYear: EXAM_YEAR }, orderBy: { schoolCode: 'asc' }, take: 300 });
  return schools.map((s) => ({ regionSlug: s.regionCode.toLowerCase(), districtSlug: s.districtCode.toLowerCase(), schoolSlug: s.schoolCode.toLowerCase() }));
}

export async function generateMetadata({ params }: Props) {
  const { regionSlug, districtSlug, schoolSlug } = await params;
  const school = await prisma.nectaResultStandard4.findFirst({
    where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase(), districtCode: districtSlug.toUpperCase(), schoolCode: schoolSlug.toUpperCase() },
    select: { schoolName: true, districtName: true, regionName: true },
  });
  if (!school) return { title: 'School not found' };
  const path = `/results/standard-4/${regionSlug}/${districtSlug}/${schoolSlug}`;
  return pageMetadata({
    title: `Standard 4 Results 2025 — ${school.schoolName}`,
    description: `Standard 4 NECTA results for ${school.schoolName}, ${school.districtName}, ${school.regionName}.`,
    path,
    languages: { en: `${path}?lang=en`, sw: `${path}?lang=sw`, 'x-default': path },
  });
}

export default async function SchoolPage({ params, searchParams }: Props) {
  const { regionSlug, districtSlug, schoolSlug } = await params;
  const { division, gender } = await searchParams;
  const school = await prisma.nectaResultStandard4.findFirst({
    where: { examYear: EXAM_YEAR, regionCode: regionSlug.toUpperCase(), districtCode: districtSlug.toUpperCase(), schoolCode: schoolSlug.toUpperCase() },
  });
  if (!school) notFound();
  const total = await prisma.nectaResultStandard4.count({
    where: { examYear: EXAM_YEAR, schoolCode: schoolSlug.toUpperCase() },
  });
  const agg = await prisma.nectaResultStandard4.aggregate({
    where: { examYear: EXAM_YEAR, schoolCode: schoolSlug.toUpperCase() },
    _avg: { points: true },
  });

  const studentWhere: Record<string, unknown> = { examYear: EXAM_YEAR, schoolCode: schoolSlug.toUpperCase() };
  if (division && ['A','B','C','D','F'].includes(division)) studentWhere.grade = division;
  if (gender && ['M','F'].includes(gender.toUpperCase())) studentWhere.gender = gender.toUpperCase();
  const students = await prisma.nectaResultStandard4.findMany({
    where: studentWhere,
    orderBy: { points: 'desc' },
    take: 100,
    select: { studentName: true, gender: true, division: true, grade: true, points: true, subjects: true, candidateNumber: true },
  });

  const avgPoints = agg._avg.points ? Math.round(agg._avg.points) : '—';
  const hasDivisions = students.some((s) => s.division);
  const passCount = hasDivisions
    ? students.filter((s) => ['I', 'II', 'III', 'IV'].includes(s.division ?? '')).length
    : students.filter((s) => ['A', 'B', 'C', 'D'].includes(s.grade ?? '')).length;
  const passRate = total ? Math.round((passCount / total) * 100) : 0;
  const topStudent = students[0];
  const divCounts = students.reduce((acc, s) => { const k = s.division || s.grade || '—'; acc[k] = (acc[k] || 0) + 1; return acc; }, {} as Record<string, number>);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: 'Home', path: '/' },
            { name: 'Results', path: '/results' },
            { name: 'Standard 4', path: '/results/standard-4' },
            { name: school.schoolName, path: `/results/standard-4/${regionSlug}/${districtSlug}/${schoolSlug}` },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'EducationalOccupationalCredential',
            name: 'NECTA Standard 4 Examination 2025',
            educationalLevel: 'Darasa la Nne',
            url: `https://zevpdf.com/results/standard-4/${regionSlug}/${districtSlug}/${schoolSlug}`,
          },
        ]}
      />
      <div>
        <h1 className="text-3xl font-bold text-brand-dark">{school.schoolName || school.schoolCode}</h1>
        <p className="mt-1 text-gray-600">{school.districtName} District, {school.regionName} Region</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4"><p className="text-sm text-gray-500">Students</p><p className="text-2xl font-bold">{total}</p></Card>
        <Card className="p-4"><p className="text-sm text-gray-500">Pass Rate</p><p className="text-2xl font-bold text-emerald-600">{passRate}%</p></Card>
        <Card className="p-4"><p className="text-sm text-gray-500">Avg Points</p><p className="text-2xl font-bold">{avgPoints}</p></Card>
        <Card className="p-4"><p className="text-sm text-gray-500">Top Candidate No.</p><p className="text-sm font-bold">{topStudent?.candidateNumber || '—'}</p></Card>
      </div>

      <div>
        <h2 className="text-xl font-semibold mb-3">Grade / Division Summary</h2>
        <div className="grid gap-2 grid-cols-2 sm:grid-cols-4 lg:grid-cols-5">
          {['I', 'II', 'III', 'IV', '0'].map((d) => (
            <div key={d} className="Card p-3 text-center">
              <p className="text-2xl font-bold">{divCounts[d] || 0}</p>
              <p className="text-xs text-gray-500">{d === '0' ? 'Division 0 (Fail)' : d}</p>
            </div>
          ))}
        </div>
      </div>

      <form method="get" className="flex flex-wrap items-center gap-2 text-sm">
        <label className="text-gray-600">Filter:</label>
        <select name="division" defaultValue={division || ''} className="rounded-lg border border-gray-200 bg-white px-3 py-1.5">
          <option value="">All divisions</option>
          {['A','B','C','D','F'].map((d) => <option key={d} value={d}>{d === '0' ? 'Division 0 (Fail)' : 'Grade / Division ' + d}</option>)}
        </select>
        <select name="gender" defaultValue={gender || ''} className="rounded-lg border border-gray-200 bg-white px-3 py-1.5">
          <option value="">All genders</option>
          <option value="M">Male</option>
          <option value="F">Female</option>
        </select>
        <button className="rounded-lg bg-[#5c0632] px-3 py-1.5 font-semibold text-white">Apply</button>
      </form>

      <div>
        <h2 className="text-xl font-semibold mb-3">Top Students</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left text-xs text-gray-500">
                <th className="p-2">#</th><th className="p-2">Name</th><th className="p-2">Gender</th><th className="p-2">Division</th><th className="p-2">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {students.slice(0, 50).map((s, i) => (
                <tr key={s.candidateNumber} className="hover:bg-gray-50">
                  <td className="p-2">{i + 1}</td>
                  <td className="p-2 font-medium">{s.studentName || "Jina halijachapishwa"}</td>
                  <td className="p-2">{s.gender}</td>
                  <td className="p-2 font-semibold">{s.division ?? s.grade ?? "—"}</td>
                  <td className="p-2">{s.points ?? "—"}</td>
                </tr>
              ))}
              {students.length > 50 && (
                <tr><td colSpan={5} className="p-4 text-center text-gray-500">Showing top 50 of {students.length} students.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
