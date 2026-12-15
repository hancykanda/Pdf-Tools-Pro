import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { getRegions } from '@/lib/schools';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { SchoolMatcher } from '@/components/schools/SchoolMatcher';
import './matcher.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'Find a School in Tanzania — Free School Matcher',
  description:
    'Answer a few questions about level, location, budget, boarding and your child’s needs, and get ranked school recommendations across Tanzania with clear explanations.',
  path: '/schools/match',
});

export default async function SchoolMatchPage() {
  const regions = await getRegions().catch(() => [] as string[]);

  return (
    <div className="match-page">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'Match', path: '/schools/match' },
        ])}
      />

      <section className="match-hero">
        <div className="match-inner">
          <p className="match-eyebrow">Smart school finder</p>
          <h1 className="match-title">
            Find the <em>right school</em> for your child
          </h1>
          <p className="match-sub">
            Tell us what matters most — level, location, budget, boarding, and the things
            your child needs. We rank schools in the directory and explain each match
            using the facts we hold on file. Prefer to write it in your own words? Start
            with the describe box below.
          </p>
          <p className="match-sub" style={{ marginTop: '0.75rem' }}>
            Not sure where to begin?{' '}
            <Link
              href="/schools/search"
              style={{ color: '#c8a45c', fontWeight: 700, textDecoration: 'underline' }}
            >
              Browse all schools
            </Link>{' '}
            instead.
          </p>
        </div>
      </section>

      <SchoolMatcher regions={regions} />
    </div>
  );
}
