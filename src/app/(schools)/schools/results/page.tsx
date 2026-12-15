import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import { getResultsOverview, type ExamType } from '@/lib/nectaResults';
import './results.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'NECTA Results by Year — CSEE & ACSEE',
  description:
    'Browse NECTA examination results for Tanzanian secondary schools by year. CSEE (Form Four) and ACSEE (Form Six) centre results with school GPA, grade and Division I rate.',
  path: '/schools/results',
});

const TYPE_CHIP: { id: ExamType; short: string }[] = [
  { id: 'csee', short: 'CSEE' },
  { id: 'acsee', short: 'ACSEE' },
];

export default async function ResultsHubPage() {
  const { years, totalResults, totalSchools } = await getResultsOverview();
  const yearCount = years.length;
  const newest = years[0]?.year;
  const oldest = years[years.length - 1]?.year;
  const rangeText =
    newest !== undefined && oldest !== undefined
      ? newest === oldest
        ? `${newest}`
        : `${oldest} to ${newest}`
      : '';

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'NECTA results', path: '/schools/results' },
        ])}
      />

      <section className="res-hero">
        <div className="res-hero-inner">
          <nav className="res-crumbs" aria-label="Breadcrumb">
            <Link href="/schools">Schools</Link>
            <span aria-hidden="true">/</span>
            <span>NECTA results</span>
          </nav>
          <h1 className="res-title">NECTA examination results</h1>
          <p className="res-lead">
            <strong>{totalResults}</strong> published NECTA results for{' '}
            <strong>{totalSchools}</strong> Tanzanian secondary schools, covering{' '}
            <strong>{yearCount}</strong> {yearCount === 1 ? 'exam year' : 'exam years'}
            {rangeText ? ` (${rangeText})` : ''}. Choose a year and exam type to see the centre
            results.
          </p>
          <p className="res-sw">
            <strong>Kiswahili:</strong> Matokeo ya NECTA kwa shule {totalSchools} yameorodheshwa
            hapa katika miaka {yearCount}.
            <br />
            Chagua mwaka na aina ya mtihani, CSEE au ACSEE, kuona matokeo ya kituo cha shule.
          </p>
        </div>
      </section>

      <div className="res-page">
        <form method="get" action="/schools/search" className="res-search" role="search">
          <label>
            <span>Find a school</span>
            <input
              type="search"
              name="q"
              placeholder="e.g. Duluti or Arusha"
              aria-label="Search schools by name or region"
            />
          </label>
          <button type="submit">Search schools</button>
        </form>

        {years.length === 0 ? (
          <div className="res-empty">
            <h2>No NECTA results yet</h2>
            <p>No published examination results are available in the directory at the moment.</p>
            <Link href="/schools" className="res-page-link is-current">
              Browse all schools
            </Link>
          </div>
        ) : (
          <section className="res-section">
            <h2 className="res-section-title">Results by year</h2>
            <div className="res-years">
              {years.map((summary) => (
                <div key={summary.year} className="res-year-card">
                  <Link href={`/schools/results/${summary.year}`} className="res-year-num">
                    {summary.year}
                  </Link>
                  <div className="res-year-types">
                    {TYPE_CHIP.filter((t) => summary[t.id] > 0).map((t) => (
                      <Link
                        key={t.id}
                        href={`/schools/results/${summary.year}/${t.id}`}
                        className="res-chip"
                      >
                        {t.short}
                        <span className="res-chip-count">({summary[t.id]})</span>
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <p className="res-note">
          Results are compiled from NECTA published examination results for the centres linked to
          each school profile. <strong>GPA (grade point average) is lower-is-better</strong>. Figures
          shown are the published centre totals and are not an official ZevPdf ranking.
        </p>
      </div>
    </>
  );
}
