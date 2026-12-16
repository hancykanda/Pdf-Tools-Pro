import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { listRegionsWithCounts, listTypesWithCounts } from '@/lib/geo';
import { SCHOOL_TYPES, schoolTypeSlug } from '@/lib/schools';
import { schoolTypeSw } from '@/lib/sw';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import '../../schools/location-pages.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Vinjari shule Tanzania — kwa aina na mkoa',
  description: 'Orodha ya shule Tanzania: shule za msingi, sekondari, ufundi, kimataifa na vyuo. Vinjari kwa aina au mkoa, uone ada na matokeo ya NECTA.',
  path: '/sw/schools',
  locale: 'sw_TZ',
  languages: { en: '/schools', sw: '/sw/schools', 'x-default': '/schools' },
});

export default async function SwSchoolsHub() {
  const regions = await listRegionsWithCounts();
  const known = new Set<string>(SCHOOL_TYPES);
  const typeCounts = (await listTypesWithCounts()).filter((t) => known.has(t.type));
  const withData = typeCounts.sort((a, b) => b.count - a.count);

  return (
    <div className="loc-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Shule', path: '/sw/schools' },
        ])}
      />
      <section className="loc-hero">
        <h1 className="loc-title">Vinjari shule Tanzania</h1>
        <p className="loc-intro">
          Chagua aina ya shule kupata orodha kwa mkoa, au nenda moja kwa moja kwa mkoa wako. Kila wasifu unaonyesha ada, matokeo ya NECTA, bweni na mawasiliano yaliyochapishwa.
        </p>
      </section>

      <section className="loc-links">
        <div className="loc-link-block">
          <h2>Kwa aina ya shule</h2>
          <ul className="loc-link-list">
            {withData.map((t) => (
              <li key={t.type}>
                <Link href={`/sw/schools/${schoolTypeSlug(t.type)}`} className="loc-link">
                  {schoolTypeSw(t.type)} <em>{t.count}</em>
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div className="loc-link-block">
          <h2>Kwa mkoa</h2>
          <ul className="loc-link-list">
            {regions.slice(0, 12).map((r) => (
              <li key={r.slug}>
                <Link href={`/sw/schools/region/${r.slug}`} className="loc-link">
                  {r.region} <em>{r.count}</em>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/sw/schools/region" className="loc-link">Mikoa yote →</Link>
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
