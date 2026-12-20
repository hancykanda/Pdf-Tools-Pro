import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { breadcrumbJsonLd, JsonLd } from '@/components/seo/JsonLd';
import {
  divisionOneRate,
  examForm,
  examTypeLabel,
  getSchoolResult,
  getSchoolResults,
  gradeFromGpaLabel,
  isExamType,
  totalCandidates,
} from '@/lib/nectaResults';
import '../../../results.css';

export const dynamic = 'force-dynamic';

type Params = {
  params: Promise<{ year: string; type: string; school: string }>;
};

function parseYear(raw: string): number | null {
  if (!/^\d{4}$/.test(raw)) return null;
  const year = Number.parseInt(raw, 10);
  return year >= 1900 && year <= 2100 ? year : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year: rawYear, type: rawType, school } = await params;
  const year = parseYear(rawYear);
  if (year === null || !isExamType(rawType)) {
    return pageMetadata({
      title: 'NECTA result not found',
      description: 'This NECTA examination result could not be found.',
      path: '/schools/results',
    });
  }
  const row = await getSchoolResult(year, rawType, school);
  if (!row) {
    return pageMetadata({
      title: 'NECTA result not found',
      description: 'This school has no published NECTA result for the selected year.',
      path: '/schools/results',
    });
  }
  const label = examTypeLabel(rawType);
  return pageMetadata({
    title: `${row.name} — ${examForm(rawType)} Results ${year} | ZevPdf`,
    description: `NECTA ${row.name} ${label} results for ${year}. Centre GPA, grade and Division I breakdown from the published NECTA centre result.`,
    path: `/schools/results/${year}/${rawType}/${school}`,
  });
}

export default async function SchoolResultPage({ params }: Params) {
  const { year: rawYear, type: rawType, school } = await params;
  const year = parseYear(rawYear);
  if (year === null || !isExamType(rawType)) notFound();

  const row = await getSchoolResult(year, rawType, school);
  if (!row) notFound();

  const all = await getSchoolResults(school);
  const others = all.filter(
    (r) => !(r.result.year === year && r.result.type === rawType),
  );

  const { result } = row;
  const label = examTypeLabel(rawType);
  const candidates = totalCandidates(result);
  const rate = divisionOneRate(result);
  const grade = gradeFromGpaLabel(result.gpaLabel);
  const passed = result.totalPassed !== null ? Math.round(result.totalPassed) : null;

  const divisions: { label: string; count: number }[] = [
    { label: 'Division I', count: result.divisions.I },
    { label: 'Division II', count: result.divisions.II },
    { label: 'Division III', count: result.divisions.III },
    { label: 'Division IV', count: result.divisions.IV },
    { label: 'Division 0', count: result.divisions.zero },
  ];

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Schools', path: '/schools' },
          { name: 'NECTA results', path: '/schools/results' },
          { name: String(year), path: `/schools/results/${year}` },
          { name: rawType.toUpperCase(), path: `/schools/results/${year}/${rawType}` },
          { name: row.name, path: `/schools/results/${year}/${rawType}/${school}` },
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
            <Link href={`/schools/results/${year}/${rawType}`}>{rawType.toUpperCase()}</Link>
            <span aria-hidden="true">/</span>
            <span>{row.name}</span>
          </nav>
          <h1 className="res-title">
            {row.name}: {label} results {year}
          </h1>
          <p className="res-lead">
            {row.name} sat the <strong>{label}</strong> examination in <strong>{year}</strong>
            {result.centre ? ` at centre ${result.centre}` : ''} in {row.region}
            {row.district ? `, ${row.district}` : ''}. The centre GPA was{' '}
            <strong>{result.gpa !== null ? result.gpa.toFixed(4) : '—'}</strong>
            {result.gpaLabel ? ` (${result.gpaLabel})` : ''}
            {passed !== null && candidates > 0
              ? `, with ${passed} of ${candidates} candidates passing`
              : ''}
            .
          </p>
          <p className="res-sw">
            <strong>Kiswahili:</strong> {row.name} ilifanya mtihani wa {label} mwaka {year}
            {result.centre ? ` katika kituo ${result.centre}` : ''}.
            <br />
            {candidates > 0
              ? `Watahiniwa ${candidates} walifanya mtihani; ${passed ?? 0} walifaulu. GPA ndogo ni bora zaidi.`
              : 'Matokeo haya yanatoka kwenye tovuti rasmi ya NECTA; GPA ndogo ni bora zaidi.'}
          </p>
        </div>
      </section>

      <div className="res-page">
        <div className="res-detail">
          <div>
            <div className="res-card">
              <h2 className="res-card-title">Centre result</h2>
              <dl className="res-facts">
                <div className="res-fact">
                  <dt>Exam type</dt>
                  <dd>{label}</dd>
                </div>
                <div className="res-fact">
                  <dt>Year</dt>
                  <dd>{year}</dd>
                </div>
                <div className="res-fact">
                  <dt>Centre number</dt>
                  <dd>{result.centre || '—'}</dd>
                </div>
                <div className="res-fact">
                  <dt>Centre GPA</dt>
                  <dd>{result.gpa !== null ? result.gpa.toFixed(4) : '—'}</dd>
                </div>
                <div className="res-fact">
                  <dt>Grade</dt>
                  <dd>{grade ?? (result.gpaLabel || '—')}</dd>
                </div>
                <div className="res-fact">
                  <dt>Total passed</dt>
                  <dd>{passed !== null ? passed : '—'}</dd>
                </div>
                <div className="res-fact">
                  <dt>Candidates</dt>
                  <dd>{candidates > 0 ? candidates : '—'}</dd>
                </div>
                <div className="res-fact">
                  <dt>Division I rate</dt>
                  <dd>{candidates > 0 ? `${(rate * 100).toFixed(1)}%` : '—'}</dd>
                </div>
              </dl>
            </div>

            <div className="res-card">
              <h2 className="res-card-title">Division breakdown</h2>
              <ul className="res-div-list">
                {divisions.map((d) => (
                  <li key={d.label} className="res-div-row">
                    <span className="res-div-label">{d.label}</span>
                    <span className="res-div-count">{d.count}</span>
                  </li>
                ))}
                <li className="res-div-row res-div-total">
                  <span className="res-div-label">Total candidates</span>
                  <span className="res-div-count">{candidates}</span>
                </li>
              </ul>
            </div>
          </div>

          <div>
            <div className="res-card">
              <h2 className="res-card-title">Official result</h2>
              {result.sourceUrl ? (
                <a
                  href={result.sourceUrl}
                  className="res-official"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  View official NECTA page
                </a>
              ) : (
                <p className="res-note">
                  No official NECTA link is stored for this sitting. Use the centre number above to
                  check the NECTA online results system.
                </p>
              )}
              <p className="res-note">
                <strong>Kiswahili:</strong> Haya ni matokeo yaliyochapishwa na NECTA. Angalia ukurasa
                rasmi wa NECTA kwa uthibitisho wa matokeo ya kituo hiki.
              </p>
            </div>

            <div className="res-card">
              <h2 className="res-card-title">More for this school</h2>
              <ul className="res-links">
                <li>
                  <Link href={`/schools/school/${row.slug}`}>View school profile</Link>
                </li>
                <li>
                  <Link href={`/schools/results/${year}/${rawType}`}>
                    All {rawType.toUpperCase()} {year} results
                  </Link>
                </li>
                {others.map((other) => (
                  <li key={other.result.key}>
                    <Link href={`/schools/results/${other.result.year}/${other.result.type}/${row.slug}`}>
                      {other.result.year} {other.result.type.toUpperCase()}
                    </Link>
                  </li>
                ))}
              </ul>
              {others.length === 0 && (
                <p className="res-count" style={{ marginTop: '0.8rem', marginBottom: 0 }}>
                  No other examination years are stored for this school.
                </p>
              )}
            </div>
          </div>
        </div>

        <Link href={`/schools/results/${year}/${rawType}`} className="res-back">
          Back to all {rawType.toUpperCase()} {year} results
        </Link>

        <p className="res-note">
          Figures are reproduced from the published NECTA centre result for this school.{' '}
          <strong>GPA (grade point average) is lower-is-better</strong>, and Division 0 counts
          candidates who did not reach Division IV.
        </p>
      </div>
    </>
  );
}
