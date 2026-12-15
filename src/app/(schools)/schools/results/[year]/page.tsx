import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  divisionOneRate,
  examTypeLabel,
  getResultsForYear,
  gradeFromGpaLabel,
  isExamType,
  totalCandidates,
  type ExamType,
} from '@/lib/nectaResults';
import '../results.css';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ year: string }>;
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
  const { year: rawYear } = await params;
  const year = parseYear(rawYear);
  if (year === null) {
    return pageMetadata({
      title: 'NECTA results not found',
      description: 'This NECTA results year could not be found.',
      path: '/schools/results',
    });
  }
  return pageMetadata({
    title: `CSEE & ACSEE NECTA Results ${year} — Schools in Tanzania`,
    description: `NECTA examination results for Tanzanian secondary schools in ${year}. CSEE (Form Four) and ACSEE (Form Six) centre results with GPA, grade and Division I rate.`,
    path: `/schools/results/${year}`,
  });
}

function candidateCount(candidates: number): string {
  return candidates > 0 ? String(candidates) : '—';
}

export default async function ResultsYearPage({ params, searchParams }: Params) {
  const [{ year: rawYear }, sp] = await Promise.all([params, searchParams]);
  const year = parseYear(rawYear);
  if (year === null) notFound();

  const requestedPage = pageNumber(sp.page);
  const { items, total, page, totalPages, counts } = await getResultsForYear(
    year,
    undefined,
    requestedPage,
  );
  if (total === 0) notFound();

  const typeList: { id: ExamType; label: string; count: number }[] = [
    { id: 'csee', label: examTypeLabel('csee'), count: counts.csee },
    { id: 'acsee', label: examTypeLabel('acsee'), count: counts.acsee },
  ];
  const availableTypes = typeList.filter((t) => t.count > 0);

  const typeBreakdown = availableTypes.map((t) => `${t.count} ${t.id.toUpperCase()}`).join(' and ');

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'NECTA results', path: '/schools/results' },
          { name: String(year), path: `/schools/results/${year}` },
        ])}
      />

      <section className="res-hero">
        <div className="res-hero-inner">
          <nav className="res-crumbs" aria-label="Breadcrumb">
            <Link href="/schools">Schools</Link>
            <span aria-hidden="true">/</span>
            <Link href="/schools/results">NECTA results</Link>
            <span aria-hidden="true">/</span>
            <span>{year}</span>
          </nav>
          <h1 className="res-title">NECTA {year} results</h1>
          <p className="res-lead">
            <strong>{total}</strong> published {year} centre results for Tanzanian secondary
            schools{typeBreakdown ? ` — ${typeBreakdown}` : ''}. Each entry links to the school and
            its official NECTA result page.
          </p>
          <p className="res-sw">
            <strong>Kiswahili:</strong> Matokeo ya NECTA ya mwaka {year} kwa shule {total}{' '}
            yameorodheshwa katika ukurasa huu.
            <br />
            Kila safu inaonyesha shule, mkoa, GPA, kiwango cha daraja na idadi ya watahiniwa.
          </p>
        </div>
      </section>

      <div className="res-page">
        {availableTypes.length > 0 && (
          <div className="res-year-types" aria-label="Filter by exam type">
            <Link href={`/schools/results/${year}`} className="res-chip">
              All exam types
              <span className="res-chip-count">({counts.all})</span>
            </Link>
            {availableTypes.map((t) => (
              <Link key={t.id} href={`/schools/results/${year}/${t.id}`} className="res-chip">
                {t.label}
                <span className="res-chip-count">({t.count})</span>
              </Link>
            ))}
          </div>
        )}

        <p className="res-count">
          Showing <strong>{items.length}</strong> of <strong>{total}</strong>{' '}
          {total === 1 ? 'result' : 'results'}
          {totalPages > 1 ? ` — page ${page} of ${totalPages}` : ''}.
        </p>

        <div className="res-table-wrap">
          <table className="res-table">
            <caption className="res-sr-only">
              NECTA {year} centre results, ordered by school name.
            </caption>
            <thead>
              <tr>
                <th scope="col">School</th>
                <th scope="col">Region</th>
                <th scope="col">Exam</th>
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
                      {isExamType(result.type) ? (
                        <Link
                          href={`/schools/results/${year}/${result.type}/${row.slug}`}
                          className="res-school-link"
                        >
                          {row.name}
                        </Link>
                      ) : (
                        row.name
                      )}
                    </td>
                    <td data-label="Region" className="res-cell-region">
                      {row.region}
                    </td>
                    <td data-label="Exam" className="res-cell-type">
                      {result.type.toUpperCase()}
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
                      {candidateCount(candidates)}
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
                href={`/schools/results/${year}?page=${page - 1}`}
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
                href={`/schools/results/${year}?page=${page + 1}`}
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
          GPA is the NECTA centre grade point average and is{' '}
          <strong>lower-is-better</strong>. Division I rate is the share of candidates placed in
          Division I. Figures are reproduced from published NECTA results.
        </p>
      </div>
    </>
  );
}
