/**
 * NECTA result helpers.
 *
 * `School.nectaResults` stores a JSON object keyed by "<type>-<year>" whose
 * values describe one exam sitting, e.g.
 *
 *   { "csee-2024": { title, year, type, centre, schoolName, region,
 *                    gpa, gpaLabel, totalPassed, divisions, sourceUrl }, ... }
 *
 * These helpers normalize that raw blob into a stable, sorted shape and derive
 * the small set of comparisons used by the profile trend chart and the
 * /schools/rankings page.
 *
 * A NECTA centre GPA is a grade point average where LOWER IS BETTER
 * (roughly 1 is best and 5 is weakest). Do not compare GPA values across
 * exam types without keeping that in mind.
 */

export type NectaExamType = 'csee' | 'acsee';

export type NectaDivisions = {
  I: number;
  II: number;
  III: number;
  IV: number;
  zero: number;
};

export type NectaExamResult = {
  /** Original object key, e.g. "csee-2024". */
  key: string;
  title: string;
  year: number;
  /** Normalised, lower-cased exam type (e.g. "csee", "acsee"). */
  type: string;
  centre: string;
  schoolName: string;
  region: string;
  /** Centre GPA; lower is better. null when absent/unparseable. */
  gpa: number | null;
  gpaLabel: string;
  totalPassed: number | null;
  divisions: NectaDivisions;
  sourceUrl: string;
};

export type GpaTrendDirection = 'improved' | 'declined' | 'stable' | 'unknown';

export type GpaTrend = {
  /** Most recent result that carries a GPA, or null. */
  latest: NectaExamResult | null;
  /** The result immediately before `latest`, or null. */
  previous: NectaExamResult | null;
  /** latest GPA − previous GPA. Negative means the GPA fell (improved). */
  delta: number | null;
  /** Mean GPA across the latest three results that carry a GPA. */
  threeYearAvg: number | null;
  direction: GpaTrendDirection;
};

export type RankSchoolsRow = {
  name: string;
  slug: string;
  region: string;
  district: string | null;
  raw: string | null;
};

export type RankedSchool = {
  rank: number;
  slug: string;
  name: string;
  region: string;
  district: string | null;
  year: number;
  type: string;
  gpa: number | null;
  gpaLabel: string;
  grade: 'A' | 'B' | 'C' | 'D' | 'F' | null;
  /** Division I candidates ÷ total candidates (0..1). */
  divisionOneRate: number;
  totalCandidates: number;
  totalPassed: number | null;
  /** Direction of the same-type GPA trend (latest vs previous). */
  trend: GpaTrendDirection;
  /** latest GPA − previous GPA of the same exam type. */
  gpaDelta: number | null;
};

/** Movement smaller than this is reported as "stable" rather than a swing. */
const GPA_STABLE_THRESHOLD = 0.05;

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const n = Number.parseFloat(value);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function asCount(value: unknown): number {
  const n = asFiniteNumber(value);
  return n === null || n < 0 ? 0 : Math.round(n);
}

function normalizeDivisions(value: unknown): NectaDivisions {
  const d = asRecord(value);
  return {
    I: asCount(d?.I),
    II: asCount(d?.II),
    III: asCount(d?.III),
    IV: asCount(d?.IV),
    zero: asCount(d?.zero ?? d?.['0']),
  };
}

function normalizeType(rawType: string, key: string): string {
  const fromValue = rawType.trim().toLowerCase();
  if (fromValue) return fromValue;
  return (key.split('-')[0] ?? '').trim().toLowerCase();
}

function yearFromKey(key: string): number | null {
  const match = key.match(/(19|20)\d{2}/);
  if (!match) return null;
  const n = Number.parseInt(match[0], 10);
  return Number.isFinite(n) ? n : null;
}

/**
 * Parse the `School.nectaResults` JSON string into a normalised, year-ascending
 * list. Bad JSON, non-object payloads and malformed entries yield [] rather
 * than throwing, so callers can always render something.
 */
export function parseNectaResults(raw: string | null): NectaExamResult[] {
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  const record = asRecord(parsed);
  if (!record) return [];

  const results: NectaExamResult[] = [];
  for (const [key, value] of Object.entries(record)) {
    const entry = asRecord(value);
    if (!entry) continue;

    const year = asFiniteNumber(entry.year) ?? yearFromKey(key);
    if (year === null) continue;

    results.push({
      key,
      title: asString(entry.title),
      year,
      type: normalizeType(asString(entry.type), key),
      centre: asString(entry.centre),
      schoolName: asString(entry.schoolName),
      region: asString(entry.region),
      gpa: asFiniteNumber(entry.gpa),
      gpaLabel: asString(entry.gpaLabel),
      totalPassed: asFiniteNumber(entry.totalPassed),
      divisions: normalizeDivisions(entry.divisions),
      sourceUrl: asString(entry.sourceUrl),
    });
  }

  return results.sort((a, b) => a.year - b.year || a.type.localeCompare(b.type));
}

/** The most recent result overall (by year), or null when there are none. */
export function latestResult(results: NectaExamResult[]): NectaExamResult | null {
  if (results.length === 0) return null;
  return results.reduce((best, r) => (r.year >= best.year ? r : best));
}

/** Total candidates across all divisions (the denominator for rate maths). */
export function totalCandidates(result: NectaExamResult): number {
  const d = result.divisions;
  return d.I + d.II + d.III + d.IV + d.zero;
}

/** Share of candidates placed in Division I, as a fraction 0..1. */
export function divisionOneRate(result: NectaExamResult): number {
  const total = totalCandidates(result);
  return total > 0 ? result.divisions.I / total : 0;
}

/**
 * Compare the latest GPA with the previous one and with the latest-3 average.
 * `delta` is latest − previous, so a negative value means the GPA dropped and
 * the school improved (lower GPA is better).
 */
export function gpaTrend(results: NectaExamResult[]): GpaTrend {
  const withGpa = results
    .filter((r): r is NectaExamResult & { gpa: number } => r.gpa !== null)
    .sort((a, b) => a.year - b.year);

  if (withGpa.length === 0) {
    return { latest: null, previous: null, delta: null, threeYearAvg: null, direction: 'unknown' };
  }

  const latest = withGpa[withGpa.length - 1];
  const previous = withGpa.length > 1 ? withGpa[withGpa.length - 2] : null;
  const delta = previous ? latest.gpa - previous.gpa : null;

  const recent = withGpa.slice(-3);
  const threeYearAvg = recent.reduce((sum, r) => sum + r.gpa, 0) / recent.length;

  const direction: GpaTrendDirection =
    delta === null
      ? 'unknown'
      : delta < -GPA_STABLE_THRESHOLD
        ? 'improved'
        : delta > GPA_STABLE_THRESHOLD
          ? 'declined'
          : 'stable';

  return { latest, previous, delta, threeYearAvg, direction };
}

/**
 * Short grade ("A".."F") from a NECTA GPA label such as "B (VERY GOOD)".
 * Returns null when the label has no derivable single-letter grade.
 */
export function gradeFromGpaLabel(gpaLabel: string | null | undefined): 'A' | 'B' | 'C' | 'D' | 'F' | null {
  if (!gpaLabel) return null;
  const trimmed = gpaLabel.trim();

  const leading = trimmed.match(/^([A-F])(?![A-Za-z])/);
  if (leading) return leading[1].toUpperCase() as 'A' | 'B' | 'C' | 'D' | 'F';

  const parenthesised = trimmed.match(/\(([A-F])\)/);
  if (parenthesised) return parenthesised[1].toUpperCase() as 'A' | 'B' | 'C' | 'D' | 'F';

  return null;
}

/**
 * Years (ascending) for which any row has a result of the given exam type.
 * Used to build the year filter on the rankings page.
 */
export function collectedYears(rows: { raw: string | null }[], type: NectaExamType): number[] {
  const years = new Set<number>();
  for (const row of rows) {
    for (const result of parseNectaResults(row.raw)) {
      if (result.type === type) years.add(result.year);
    }
  }
  return [...years].sort((a, b) => a - b);
}

/**
 * Rank schools on one exam type. When `year` is omitted the school's latest
 * sitting of that type is used; otherwise only schools with a result for that
 * exact type and year are included.
 *
 * Ordering: GPA ascending (lower is better), then Division I rate descending,
 * then name. Schools whose GPA is missing sort last within their group.
 */
export function rankSchools(
  rows: RankSchoolsRow[],
  type: NectaExamType,
  year?: number,
): RankedSchool[] {
  const ranked: RankedSchool[] = [];

  for (const row of rows) {
    const ofType = parseNectaResults(row.raw).filter((r) => r.type === type);
    if (ofType.length === 0) continue;

    const picked =
      year !== undefined ? ofType.filter((r) => r.year === year).at(-1) : ofType.at(-1);
    if (!picked) continue;

    const trend = gpaTrend(ofType);
    ranked.push({
      rank: 0,
      slug: row.slug,
      name: row.name,
      region: row.region,
      district: row.district,
      year: picked.year,
      type: picked.type,
      gpa: picked.gpa,
      gpaLabel: picked.gpaLabel,
      grade: gradeFromGpaLabel(picked.gpaLabel),
      divisionOneRate: divisionOneRate(picked),
      totalCandidates: totalCandidates(picked),
      totalPassed: picked.totalPassed,
      trend: trend.direction,
      gpaDelta: trend.delta,
    });
  }

  ranked.sort((a, b) => {
    if (a.gpa === null && b.gpa !== null) return 1;
    if (a.gpa !== null && b.gpa === null) return -1;
    if (a.gpa !== null && b.gpa !== null && a.gpa !== b.gpa) return a.gpa - b.gpa;
    if (a.divisionOneRate !== b.divisionOneRate) return b.divisionOneRate - a.divisionOneRate;
    return a.name.localeCompare(b.name);
  });

  return ranked.map((row, i) => ({ ...row, rank: i + 1 }));
}
