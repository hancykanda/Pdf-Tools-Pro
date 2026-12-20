import type { Metadata } from 'next';
import Link from 'next/link';
import { prisma } from '@/lib/prisma';
import { pageMetadata } from '@/lib/seo';
import { slugify } from '@/lib/slug';
import '../../schools.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Schools by Country in Africa',
  description: 'Browse school directories by country across Africa — profiles, locations, published results and photos where the source provides them.',
  path: '/schools/country',
});

export default async function CountriesPage() {
  const rows = await prisma.school.groupBy({ by: ['country'], where: { published: true }, _count: true, orderBy: { country: 'asc' } });
  return (
    <div className="sc-section">
      <div className="sc-inner">
        <h1>Schools by country</h1>
        <p style={{ color: '#6b5663', margin: '8px 0 20px' }}>Browse school profiles we have verified from public directories. Facts come from the listed source on each profile.</p>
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
