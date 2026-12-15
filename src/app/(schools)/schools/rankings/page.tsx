import type { Metadata } from 'next';
import Link from 'next/link';
import { pageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  collectedYears,
  rankSchools,
  type NectaExamType,
  type RankSchoolsRow,
  type RankedSchool,
} from '@/lib/necta';
import './rankings.css';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = pageMetadata({
  title: 'NECTA School Rankings — CSEE & ACSEE GPA',
  description:
    'Compare Tanzanian secondary schools by NECTA CSEE and ACSEE centre GPA, Division I rate and candidate counts. GPA is a lower-is-better figure. This is an independent ZevPdf comparison built from published NECTA results, not an official government ranking.',
  path: '/schools/rankings',
});

const TYPE_TABS: { id: NectaExamType; label: string; short: string }[] = [
  { id: 'csee', label: 'CSEE (Form 4)', short: 'CSEE' },
  { id: 'acsee', label: 'ACSEE (Form 6)', short: 'ACSEE' },
];

const TREND_LABEL: Record<RankedSchool['trend'], string> = {
  improved: 'Improved',
  declined: 'Declined',
  stable: 'Stable',
  unknown: '—',
};

const TREND_GLYPH: Record<RankedSchool['trend'], string> = {
  improved: '↑',
  declined: '↓',
  stable: '→',
  unknown: '·',
};

function normalizeType(value: string | undefined): NectaExamType | null {
  return value === 'csee' || value === 'acsee' ? value : null;
}

function rankingsHref(type: NectaExamType, year?: number): string {
  const params = new URLSearchParams();
  params.set('type', type);
  if (year !== undefined) params.set('year', String(year));
  return `/schools/rankings?${params.toString()}`;
}

function gradeText(row: RankedSchool): string {
  if (row.grade) return row.grade;
  if (row.gpaLabel) return row.gpaLabel;
  return '—';
}

export default async function RankingsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; year?: string }>;
}) {
  const params = await searchParams;

  const schools = await prisma.school
    .findMany({
      where: { published: true, nectaResults: { not: null } },
      select: {
        slug: true,
        name: true,
        region: true,
        district: true,
        nectaResults: true,
        verified: true,
      },
      orderBy: { name: 'asc' },
      take: 2000,
    })
    .catch(() => []);

  const rows: RankSchoolsRow[] = schools.map((s) => ({
    name: s.name,
    slug: s.slug,
    region: s.region,
    district: s.district,
    raw: s.nectaResults,
  }));
  const verifiedBySlug = new Map(schools.map((s) => [s.slug, s.verified]));

  const cseeYears = collectedYears(rows, 'csee');
  const acseeYears = collectedYears(rows, 'acsee');
  const yearsFor = (type: NectaExamType) => (type === 'csee' ? cseeYears : acseeYears);

  const requestedType = normalizeType(params.type);
  const type: NectaExamType = requestedType ?? (cseeYears.length > 0 ? 'csee' : 'acsee');
  const years = yearsFor(type);
  const latestYear = years.length > 0 ? years[years.length - 1] : undefined;
  const requestedYear = Number.parseInt(params.year ?? '', 10);
  const year = Number.isFinite(requestedYear) && years.includes(requestedYear) ? requestedYear : latestYear;

  const ranked = rankSchools(rows, type, year);
  const examShort = TYPE_TABS.find((t) => t.id === type)?.short ?? type.toUpperCase();
  const selectionLabel = year !== undefined ? `${year} ${examShort}` : examShort;

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'Rankings', path: '/schools/rankings' },
        ])}
      />

      <section className="rk-hero">
        <div className="rk-hero-inner">
          <nav className="rk-crumbs" aria-label="Breadcrumb">
            <Link href="/schools">Schools</Link>
            <span aria-hidden="true">/</span>
            <span>Rankings</span>
          </nav>
          <h1 className="rk-title">NECTA school rankings</h1>
          <p className="rk-lead">
            Compare schools by their published NECTA centre results. Rankings below are sorted by
            centre GPA — a <strong>lower-is-better</strong> average of candidate grades — with the
            Division I rate as the tie-breaker.
          </p>
        </div>
      </section>

      <div className="rk-page">
        <div className="rk-toolbar" role="group" aria-label="Ranking filters">
          <div className="rk-tabs" role="tablist" aria-label="Exam type">
            {TYPE_TABS.map((tab) => {
              const disabled = yearsFor(tab.id).length === 0;
              if (disabled) {
                return (
                  <span key={tab.id} className="rk-tab is-disabled" aria-disabled="true">
                    {tab.label}
                  </span>
                );
              }
              const active = type === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={rankingsHref(tab.id)}
                  className={`rk-tab${active ? ' is-active' : ''}`}
                  role="tab"
                  aria-selected={active}
                >
                  {tab.label}
                </Link>
              );
            })}
          </div>

          {years.length > 0 && (
            <div className="rk-years" role="group" aria-label="Year">
              {[...years].reverse().map((y) => (
                <Link
                  key={y}
                  href={rankingsHref(type, y)}
                  className={`rk-year${year === y ? ' is-active' : ''}`}
                  aria-current={year === y ? 'true' : undefined}
                >
                  {y}
                </Link>
              ))}
            </div>
          )}
        </div>

        <p className="rk-count">
          {ranked.length === 0
            ? 'No schools with published results for this selection.'
            : `${ranked.length} school${ranked.length === 1 ? '' : 's'} ranked on ${selectionLabel} results.`}
        </p>

        {ranked.length === 0 ? (
          <div className="rk-empty">
            <h2>Nothing to rank yet</h2>
            <p>
              No published NECTA results of this exam type are available in the directory yet.
              Try another exam type or year.
            </p>
            <Link href="/schools" className="rk-empty-link">
              Browse all schools
            </Link>
          </div>
        ) : (
          <div className="rk-table-wrap">
            <table className="rk-table">
              <caption className="rk-sr-only">
                NECTA {TYPE_TABS.find((t) => t.id === type)?.label ?? type} rankings, sorted by centre
                GPA ascending with Division I rate as tie-breaker.
              </caption>
              <thead>
                <tr>
                  <th scope="col" className="rk-col-rank">#</th>
                  <th scope="col">School</th>
                  <th scope="col">Region</th>
                  <th scope="col">GPA</th>
                  <th scope="col">Grade</th>
                  <th scope="col">Div I</th>
                  <th scope="col">Candidates</th>
                  <th scope="col">Trend</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((row) => (
                  <tr key={row.slug}>
                    <td data-label="Rank" className="rk-cell-rank">{row.rank}</td>
                    <td data-label="School" className="rk-cell-school">
                      <Link href={`/schools/school/${row.slug}`} className="rk-school">
                        {row.name}
                      </Link>
                      {verifiedBySlug.get(row.slug) && <span className="rk-verified">Verified</span>}
                    </td>
                    <td data-label="Region" className="rk-cell-region">
                      {row.region}
                      {row.district ? <span className="rk-district">, {row.district}</span> : null}
                    </td>
                    <td data-label="GPA" className="rk-cell-gpa">
                      {row.gpa !== null ? row.gpa.toFixed(2) : '—'}
                    </td>
                    <td data-label="Grade" className="rk-cell-grade">{gradeText(row)}</td>
                    <td data-label="Div I rate" className="rk-cell-div1">
                      {(row.divisionOneRate * 100).toFixed(1)}%
                    </td>
                    <td data-label="Candidates" className="rk-cell-cand">
                      {row.totalCandidates > 0 ? row.totalCandidates : row.totalPassed ?? '—'}
                    </td>
                    <td data-label="Trend" className="rk-cell-trend">
                      <span className={`rk-trend is-${row.trend}`}>
                        <span aria-hidden="true">{TREND_GLYPH[row.trend]}</span>
                        {TREND_LABEL[row.trend]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="rk-note">
          Results are compiled from NECTA published examination results for the centres linked to
          each school profile. <strong>GPA (grade point average) is lower-is-better</strong> — a
          school with a lower GPA placed its candidates in stronger grades on average. Division I
          rate is the share of candidates placed in Division I. This is an independent ZevPdf
          comparison generated from published results; it is not an official government ranking and
          does not reflect factors beyond the figures shown.
        </p>
      </div>
    </>
  );
}
