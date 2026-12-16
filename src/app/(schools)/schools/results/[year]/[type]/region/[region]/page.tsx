import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { regionFromSlug, regionToSlug } from '@/lib/geo';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  divisionOneRate,
  examForm,
  examTypeLabel,
  getResultRegions,
  getResultsByRegion,
  gradeFromGpaLabel,
  isExamType,
  totalCandidates,
} from '@/lib/nectaResults';
import '../../../../results.css';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ year: string; type: string; region: string }>;
};

function parseYear(raw: string): number | null {
  if (!/^\d{4}$/.test(raw)) return null;
  const year = Number.parseInt(raw, 10);
  return year >= 1900 && year <= 2100 ? year : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year: rawYear, type: rawType, region } = await params;
  const year = parseYear(rawYear);
  if (year === null || !isExamType(rawType)) {
    return pageMetadata({ title: 'NECTA results not found', description: 'These NECTA examination results could not be found.', path: '/schools/results' });
  }
  const canonical = await regionFromSlug(region);
  if (!canonical) {
    return pageMetadata({ title: 'NECTA results not found', description: 'These NECTA examination results could not be found.', path: '/schools/results' });
  }
  const label = examTypeLabel(rawType);
  return pageMetadata({
    title: `${rawType.toUpperCase()} ${year} results in ${canonical} — ranked schools`,
    description: `NECTA ${label} ${year} centre results for schools in ${canonical}, Tanzania — ranked by centre GPA (lower is better) with Division I rate and candidate counts.`,
    path: `/schools/results/${year}/${rawType}/region/${regionToSlug(canonical)}`,
  });
}

export default async function ResultsRegionPage({ params }: Params) {
  const { year: rawYear, type: rawType, region } = await params;
  const year = parseYear(rawYear);
  if (year === null || !isExamType(rawType)) notFound();
  const canonical = await regionFromSlug(region);
  if (!canonical) notFound();

  const [listing, regions] = await Promise.all([
    getResultsByRegion(year, rawType, canonical),
    getResultRegions(year, rawType),
  ]);
  if (listing.total === 0) notFound();

  const label = examTypeLabel(rawType);
  const short = rawType.toUpperCase();
  const others = regions.filter((r) => r.region.toLowerCase() !== canonical.toLowerCase()).slice(0, 12);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'NECTA results', path: '/schools/results' },
          { name: String(year), path: `/schools/results/${year}` },
          { name: short, path: `/schools/results/${year}/${rawType}` },
          { name: canonical, path: `/schools/results/${year}/${rawType}/region/${regionToSlug(canonical)}` },
        ])}
      />

      <section className="res-hero">
        <div className="res-hero-inner">
          <nav className="res-crumbs" aria-label="Breadcrumb">
            <Link href="/schools/results">NECTA results</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/schools/results/${year}`}>{year}</Link>
            <span aria-hidden="true">/</span>
            <Link href={`/schools/results/${year}/${rawType}`}>{short}</Link>
            <span aria-hidden="true">/</span>
            <span>{canonical}</span>
          </nav>
          <h1 className="res-title">{short} {year} results in {canonical}</h1>
          <p className="res-lead">
            <strong>{listing.total}</strong> {listing.total === 1 ? 'school' : 'schools'} in {canonical} have
            published {label} centre results for {year}. Ranked by centre GPA — <strong>lower is better</strong>.
          </p>
          <p className="res-sw">
            <strong>Kiswahili:</strong> Matokeo ya {label} {year} kwa shule {listing.total} {canonical}.
            GPA ndogo ni bora; {listing.ranked} shule zimepangwa kwa GPA.
          </p>
        </div>
      </section>

      <div className="res-page">
        <div className="res-year-types" aria-label="Related result pages">
          <Link href={`/schools/results/${year}/${rawType}`} className="res-chip">
            {short} {year} nationwide
            <span className="res-chip-count">({listing.total})</span>
          </Link>
          <Link href={`/schools/region/${regionToSlug(canonical)}`} className="res-chip">
            All schools in {canonical}
          </Link>
        </div>

        <div className="res-table-wrap">
          <table className="res-table">
            <caption className="res-sr-only">
              {label} {year} centre results for {canonical}, ranked by GPA (lower is better).
            </caption>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">School</th>
                <th scope="col">GPA</th>
                <th scope="col">Grade</th>
                <th scope="col">Div I rate</th>
                <th scope="col">Candidates</th>
              </tr>
            </thead>
            <tbody>
              {listing.items.map((row, i) => {
                const { result } = row;
                const candidates = totalCandidates(result);
                const rate = divisionOneRate(result);
                return (
                  <tr key={`${row.slug}-${result.key}`}>
                    <td data-label="#" className="res-cell-rank">{i + 1}</td>
                    <td data-label="School" className="res-cell-school">
                      <Link href={`/schools/results/${year}/${rawType}/${row.slug}`} className="res-school-link">
                        {row.name}
                      </Link>
                      {row.district && <span className="res-cell-sub"> {row.district}</span>}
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

        {others.length > 0 && (
          <section className="res-regions" aria-label="Results in other regions">
            <h2>Other regions — {short} {year}</h2>
            <div className="res-year-types">
              {others.map((r) => (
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

        <p className="res-note">
          Ranked from NECTA published {examForm(rawType)} centre results only — no paid placement.
          Schools without a published GPA are listed after ranked schools. Never compare GPA across
          different exam types.
        </p>
      </div>
    </>
  );
}
