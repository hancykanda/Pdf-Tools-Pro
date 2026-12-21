import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { serverTr } from '@/lib/i18n-server';
import { slugify } from '@/lib/slug';
import { SchoolCard } from '@/components/schools/SchoolCard';
import '../../location-pages.css';

export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ country: string }>; searchParams: Promise<{ page?: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { country: raw } = await params;
  const rows = await prisma.school.findMany({ where: { published: true }, select: { country: true }, distinct: ['country'] }).catch(() => []);
  const country = rows.find((r) => slugify(r.country) === raw)?.country;
  if (!country) return { ...pageMetadata({ title: 'Country not found', description: 'This country is not in the ZevPdf schools directory.', path: '/schools/country' }), robots: { index: false, follow: false } };
  return {
    ...pageMetadata({
      title: `Schools in ${country}`,
      description: `Browse ${country} school profiles on ZevPdf — locations, published exam results and photos where the source provides them.`,
      path: `/schools/country/${raw}`,
    }),
    robots: { index: false, follow: false },
  };
}

export default async function CountryPage({ params, searchParams }: Params) {
  const { country: raw } = await params;
  const { page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);
  const rows = await prisma.school.findMany({ where: { published: true }, select: { country: true }, distinct: ['country'] }).catch(() => []);
  const country = rows.find((r) => slugify(r.country) === raw)?.country;
  if (!country) notFound();

  const [total, schools] = await Promise.all([
    prisma.school.count({ where: { published: true, country } }),
    prisma.school.findMany({
      where: { published: true, country },
      select: {
        id: true, slug: true, name: true, type: true, region: true, district: true,
        logoUrl: true, coverUrl: true, ratingAvg: true, ratingCount: true,
        verified: true, featured: true,
      },
      orderBy: [{ featured: 'desc' }, { name: 'asc' }],
      skip: (page - 1) * 48,
      take: 48,
    }),
  ]);
  const pages = Math.max(1, Math.ceil(total / 48));

  return (
    <div className="sc-section">
      <div className="sc-inner">
        <Link href="/schools/country" style={{ color: '#5c0632', fontWeight: 600 }}>← {await serverTr('schools.countries')}</Link>
        <h1>Schools in {country}</h1>
        <p style={{ color: '#6b5663', margin: '8px 0 20px' }}>{total.toLocaleString()} profile{total === 1 ? '' : 's'} · page {page} of {pages}. Every profile links to its public source.</p>
        <div className="school-similar-grid">
          {schools.map((s) => <SchoolCard key={s.id} school={s} />)}
        </div>
        <nav className="mt-8 flex gap-4" aria-label="Pagination">
          {page > 1 && <Link href={`/schools/country/${raw}?page=${page - 1}`}>← Previous</Link>}
          {page < pages && <Link href={`/schools/country/${raw}?page=${page + 1}`}>Next →</Link>}
        </nav>
      </div>
    </div>
  );
}
