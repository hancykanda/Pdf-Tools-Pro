import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { listRegionsWithCounts } from '@/lib/geo';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import '../../../schools/location-pages.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Shule kwa mikoa — Tanzania',
  description: 'Vinjari shule Tanzania kwa mkoa. Chagua mkoa kuona shule zote zilizoorodheshwa, kwa ngazi na bweni.',
  path: '/sw/schools/region',
  locale: 'sw_TZ',
});

export default async function SwRegionsIndex() {
  const regions = await listRegionsWithCounts();
  const total = regions.reduce((sum, r) => sum + r.count, 0);

  return (
    <div className="loc-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Shule', path: '/sw/schools/region' },
          { name: 'Mikoa', path: '/sw/schools/region' },
        ])}
      />
      <section className="loc-hero">
        <nav className="loc-crumbs" aria-label="Breadcrumb">
          <Link href="/sw/schools/region">Shule</Link>
        </nav>
        <h1 className="loc-title">Shule kwa mikoa</h1>
        <p className="loc-intro">
          Shule {total} zimeorodheshwa katika mikoa {regions.length} Tanzania. Chagua mkoa kuona shule zote, kwa ngazi na bweni.
        </p>
      </section>

      <section className="loc-links">
        <div className="loc-link-block">
          <h2>Mikoa</h2>
          <ul className="loc-link-list">
            {regions.map((r) => (
              <li key={r.slug}>
                <Link href={`/sw/schools/region/${r.slug}`} className="loc-link">
                  {r.region} <em>{r.count}</em>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
