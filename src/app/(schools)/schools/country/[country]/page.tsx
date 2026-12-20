import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { slugify } from '@/lib/slug';
import { SchoolCard } from '@/components/schools/SchoolCard';
import '../../location-pages.css';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ country: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { country: raw } = await params;
  const rows = await prisma.school.findMany({ where: { published: true }, select: { country: true }, distinct: ['country'] }).catch(() => []);
  const country = rows.find((r) => slugify(r.country) === raw)?.country;
  if (!country) return pageMetadata({ title: 'Country not found', description: 'This country is not in the ZevPdf schools directory.', path: '/schools/country' });
  return pageMetadata({
    title: `Schools in ${country}`,
    description: `Browse ${country} school profiles on ZevPdf — locations, published exam results and photos where the source provides them.`,
    path: `/schools/country/${raw}`,
  });
}

export default async function CountryPage({ params }: Params) {
  const { country: raw } = await params;
  const rows = await prisma.school.findMany({ where: { published: true }, select: { country: true }, distinct: ['country'] }).catch(() => []);
  const country = rows.find((r) => slugify(r.country) === raw)?.country;
  if (!country) notFound();

  const schools = await prisma.school.findMany({
    where: { published: true, country },
    select: {
      id: true, slug: true, name: true, type: true, region: true, district: true,
      logoUrl: true, coverUrl: true, ratingAvg: true, ratingCount: true,
      verified: true, featured: true,
    },
    orderBy: [{ featured: 'desc' }, { name: 'asc' }],
  });

  return (
    <div className="sc-section">
      <div className="sc-inner">
        <Link href="/schools/country" style={{ color: '#5c0632', fontWeight: 600 }}>← All countries</Link>
        <h1>Schools in {country}</h1>
        <p style={{ color: '#6b5663', margin: '8px 0 20px' }}>{schools.length} verified profile{schools.length === 1 ? '' : 's'}. Every profile links to its public source.</p>
        <div className="school-similar-grid">
          {schools.map((s) => <SchoolCard key={s.id} school={s} />)}
        </div>
      </div>
    </div>
  );
}
