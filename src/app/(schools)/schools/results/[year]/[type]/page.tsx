import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  divisionOneRate,
  examForm,
  examTypeLabel,
  getResultRegions,
  getResultsForYear,
  gradeFromGpaLabel,
  isExamType,
  totalCandidates,
} from '@/lib/nectaResults';
import { regionToSlug } from '@/lib/geo';
import '../../results.css';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ year: string; type: string }>;
  searchParams: Promise<{ page?: string }>;
};

function parseYear(raw: string): number | null {
  if (!/^\d{4}$/.test(raw)) return null;
  const year = Number.parseInt(raw, 10);
  return year >= 1900 && year <= 2100 ? year : null;
}

function pageNumber(raw: string | undefined): number {
  const n = Number.parseInt(raw ?? '', 10);
  return Number.isFinite(n) && n > 0 ? n : 1;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year: rawYear, type: rawType } = await params;
  const year = parseYear(rawYear);
  if (year === null || !isExamType(rawType)) {
    return pageMetadata({
      title: 'NECTA results not found',
      description: 'These NECTA examination results could not be found.',
      path: '/schools/results',
    });
  }
  const label = examTypeLabel(rawType);
  return pageMetadata({
    title: `${rawType.toUpperCase()} ${examForm(rawType)} Results ${year} — Schools in Tanzania`,
    description: `${label} examination results for ${year}. Centre GPA, grade and Division I rate for Tanzanian secondary schools with published NECTA results.`,
    path: `/schools/results/${year}/${rawType}`,
  });
}

export default async function ResultsTypePage({ params, searchParams }: Params) {
  const [{ year: rawYear, type: rawType }, sp] = await Promise.all([params, searchParams]);
  const year = parseYear(rawYear);
  if (year === null || !isExamType(rawType)) notFound();

  const requestedPage = pageNumber(sp.page);
  const { items, total, page, totalPages, counts } = await getResultsForYear(
    year,
    rawType,
    requestedPage,
  );
  if (total === 0) notFound();

  const regions = await getResultRegions(year, rawType);

  const label = examTypeLabel(rawType);
  const short = rawType.toUpperCase();
  const otherType = rawType === 'csee' ? 'acsee' : 'csee';
  const otherCount = counts[otherType];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'NECTA results', path: '/schools/results' },
          { name: String(year), path: `/schools/results/${year}` },
          { name: short, path: `/schools/results/${year}/${rawType}` },
        ])}
      />

      <section className="res-hero">
        <div className="res-hero-inner">
          <nav className="res-crumbs" aria-label="Breadcrumb">
            <Link href="/schools">Schools</Link>
            <span aria-hidden="true">/</span>
            <Link href="/schools/results">NECTA results</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/schools/results/${year}`}>{year}</Link>
            <span aria-hidden="true">/</span>
            <span>{short}</span>
          </nav>
          <h1 className="res-title">
            {label} results {year}
          </h1>
          <p className="res-lead">
            <strong>{total}</strong> Tanzanian {total === 1 ? 'school has' : 'schools have'}{' '}
            published {label} centre results for {year}. The table lists centre GPA, grade and the
            share of candidates in Division I.
          </p>
          <p className="res-sw">
            <strong>Kiswahili:</strong> Matokeo ya {label} ya mwaka {year} kwa shule {total}{' '}
            yameorodheshwa hapa.
            <br />
            GPA ndogo ni bora; kiwango cha divishani ya kwanza kinaonyesha idadi ya watahiniwa
            waliofaulu vizuri.
          </p>
        </div>
      </section>

      <div className="res-page">
        <div className="res-year-types" aria-label="Switch exam type">
          <Link href={`/schools/results/${year}`} className="res-chip">
            All {year} results
            <span className="res-chip-count">({counts.all})</span>
          </Link>
          <span className="res-chip">
            {short}
            <span className="res-chip-count">({total})</span>
          </span>
          {otherCount > 0 && (
            <Link href={`/schools/results/${year}/${otherType}`} className="res-chip">
              {examTypeLabel(otherType)}
              <span className="res-chip-count">({otherCount})</span>
            </Link>
          )}
        </div>

        <p className="res-count">
          Showing <strong>{items.length}</strong> of <strong>{total}</strong>{' '}
          {total === 1 ? 'school' : 'schools'}
          {totalPages > 1 ? ` — page ${page} of ${totalPages}` : ''}.
        </p>

        <div className="res-table-wrap">
          <table className="res-table">
            <caption className="res-sr-only">
              {label} {year} centre results, ordered by school name.
            </caption>
            <thead>
              <tr>
                <th scope="col">School</th>
                <th scope="col">Region</th>
                <th scope="col">GPA</th>
                <th scope="col">Grade</th>
                <th scope="col">Div I rate</th>
                <th scope="col">Candidates</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => {
                const { result } = row;
                const candidates = totalCandidates(result);
                const rate = divisionOneRate(result);
                return (
                  <tr key={`${row.slug}-${result.key}`}>
                    <td data-label="School" className="res-cell-school">
                      <Link
                        href={`/schools/results/${year}/${rawType}/${row.slug}`}
                        className="res-school-link"
                      >
                        {row.name}
                      </Link>
                    </td>
                    <td data-label="Region" className="res-cell-region">
                      {row.region}
                    </td>
                    <td data-label="GPA" className="res-cell-gpa">
                      {result.gpa !== null ? result.gpa.toFixed(4) : '—'}
                    </td>
                    <td data-label="Grade" className="res-cell-grade">
                      {gradeFromGpaLabel(result.gpaLabel) ?? (result.gpaLabel || '—')}
                    </td>
                    <td data-label="Div I rate" className="res-cell-div1">
                      {candidates > 0 ? `${(rate * 100).toFixed(1)}%` : '—'}
                    </td>
                    <td data-label="Candidates" className="res-cell-cand">
                      {candidates > 0 ? candidates : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <nav className="res-pagination" aria-label="Pagination">
            {page > 1 ? (
              <Link
                href={`/schools/results/${year}/${rawType}?page=${page - 1}`}
                className="res-page-link"
                rel="prev"
              >
                Previous
              </Link>
            ) : (
              <span className="res-page-link is-disabled">Previous</span>
            )}
            <span className="res-page-status">
              Page {page} of {totalPages}
            </span>
            {page < totalPages ? (
              <Link
                href={`/schools/results/${year}/${rawType}?page=${page + 1}`}
                className="res-page-link"
                rel="next"
              >
                Next
              </Link>
            ) : (
              <span className="res-page-link is-disabled">Next</span>
            )}
          </nav>
        )}

        <p className="res-note">
          Figures are reproduced from NECTA published {label} results. GPA is{' '}
          <strong>lower-is-better</strong> and Division I rate is the share of candidates placed in
          Division I.
        </p>

        {regions.length > 0 && (
          <section className="res-regions" aria-label={`${short} ${year} results by region`}>
            <h2>{short} {year} results by region</h2>
            <div className="res-year-types">
              {regions.map((r) => (
                <Link
                  key={r.region}
                  href={`/schools/results/${year}/${rawType}/region/${regionToSlug(r.region)}`}
                  className="res-chip"
                >
                  {r.region}
                  <span className="res-chip-count">({r.count})</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
