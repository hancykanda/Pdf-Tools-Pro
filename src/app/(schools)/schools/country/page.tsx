import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { serverTr } from '@/lib/i18n-server';
import { slugify } from '@/lib/slug';
import '../../schools.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  ...pageMetadata({
  title: 'Schools by Country in Africa',
  description: 'Browse school directories by country across Africa — profiles, locations, published results and photos where the source provides them.',
    path: '/schools/country',
  }),
  robots: { index: false, follow: false },
};

export default async function CountriesPage() {
  const rows = await prisma.school.groupBy({ by: ['country'], where: { published: true }, _count: true, orderBy: { country: 'asc' } });
  return (
    <div className="sc-section">
      <div className="sc-inner">
        <h1>{await serverTr('country.title')}</h1>
        <p style={{ color: '#6b5663', margin: '8px 0 20px' }}>{await serverTr('country.sub')}</p>
        <div className="school-similar-grid">
          {rows.map((r) => (
            <Link key={r.country} href={`/schools/country/${slugify(r.country)}`} className="school-card">
              <strong>{r.country}</strong>
              <span>{r._count} school{r._count === 1 ? '' : 's'}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
