/**
 * NECTA results helpers for the /schools/results pages.
 *
 * `School.nectaResults` stores a JSON object keyed by "<type>-<year>" whose
 * values describe one exam sitting, e.g.
 *
 *   { "csee-2024": { title, year, type, centre, schoolName, region,
 *                    gpa, gpaLabel, totalPassed, divisions, sourceUrl }, ... }
 *
 * A NECTA centre GPA (grade point average) is lower-is-better: roughly 1 is
 * best and 5 is weakest. Never compare GPA across exam types.
 *
 * This module is intentionally self-contained so it does not couple to the
 * older `src/lib/necta.ts` helpers.
 */

import { cache } from 'react';
import { prisma } from '@/lib/prisma';

export type ExamType = 'csee' | 'acsee';

export const EXAM_TYPES: readonly ExamType[] = ['csee', 'acsee'];

/** Narrow an arbitrary URL segment to a known exam type. */
export function isExamType(value: string): value is ExamType {
  return value === 'csee' || value === 'acsee';
}

/** "CSEE (Form Four)" / "ACSEE (Form Six)". */
export function examTypeLabel(type: ExamType): string {
  return type === 'csee' ? 'CSEE (Form Four)' : 'ACSEE (Form Six)';
}

/** "Form Four" / "Form Six". */
export function examForm(type: ExamType): string {
  return type === 'csee' ? 'Form Four' : 'Form Six';
}

export type Divisions = {
  I: number;
  II: number;
  III: number;
  IV: number;
  zero: number;
};

export type NectaResult = {
  /** Original object key, e.g. "csee-2024". */
  key: string;
  title: string;
  year: number;
  /** Normalised, lower-cased exam type. */
  type: string;
  centre: string;
  schoolName: string;
  region: string;
  /** Centre GPA; lower is better. null when absent/unparseable. */
  gpa: number | null;
  gpaLabel: string;
  totalPassed: number | null;
  divisions: Divisions;
  sourceUrl: string;
};

export type ResultRow = {
  slug: string;
  name: string;
  region: string;
  district: string | null;
  result: NectaResult;
};

export type YearSummary = {
  year: number;
  total: number;
  csee: number;
  acsee: number;
};

export type ResultsOverview = {
  years: YearSummary[];
  totalResults: number;
  totalSchools: number;
};

export type YearResults = {
  items: ResultRow[];
  total: number;
  page: number;
  totalPages: number;
  counts: { all: number; csee: number; acsee: number };
};

const PAGE_SIZE = 24;
const MAX_ROWS = 2000;

// ── tolerant parsing ────────────────────────────────────────────────────────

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

function normalizeDivisions(value: unknown): Divisions {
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
 * Parse the `School.nectaResults` JSON string into a normalised list, newest
 * first (then by exam type, then by school name). Bad JSON, non-object payloads
 * and malformed entries yield [] rather than throwing.
 */
export function parseResults(raw: string | null | undefined): NectaResult[] {
  if (!raw) return [];

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }

  const record = asRecord(parsed);
  if (!record) return [];

  const results: NectaResult[] = [];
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

  return results.sort(
    (a, b) =>
      b.year - a.year ||
      a.type.localeCompare(b.type) ||
      a.schoolName.localeCompare(b.schoolName),
  );
}

/** Total candidates across every division (Division 0 counts as candidates). */
export function totalCandidates(result: NectaResult): number {
  const d = result.divisions;
  return d.I + d.II + d.III + d.IV + d.zero;
}

/** Share of candidates placed in Division I, as a fraction 0..1. */
export function divisionOneRate(result: NectaResult): number {
  const total = totalCandidates(result);
  return total > 0 ? result.divisions.I / total : 0;
}

/**
 * Short grade ("A".."F") from a NECTA GPA label such as "B (VERY GOOD)".
 * Returns null when no single-letter grade can be derived.
 */
export function gradeFromGpaLabel(gpaLabel: string | null | undefined): string | null {
  if (!gpaLabel) return null;
  const trimmed = gpaLabel.trim();
  const leading = trimmed.match(/^([A-F])(?![A-Za-z])/);
  if (leading) return leading[1].toUpperCase();
  const parenthesised = trimmed.match(/\(([A-F])\)/);
  if (parenthesised) return parenthesised[1].toUpperCase();
  return null;
}

// ── queries ─────────────────────────────────────────────────────────────────

type SchoolRow = {
  slug: string;
  name: string;
  region: string;
  district: string | null;
  nectaResults: string | null;
};

const SCHOOL_SELECT = {
  slug: true,
  name: true,
  region: true,
  district: true,
  nectaResults: true,
} as const;

/** All published schools that carry results, capped and memoised per request. */
const loadAllSchools = cache(async (): Promise<SchoolRow[]> => {
  return prisma.school
    .findMany({
      where: { published: true, nectaResults: { not: null } },
      select: SCHOOL_SELECT,
      orderBy: { name: 'asc' },
      take: MAX_ROWS,
    })
    .catch(() => [] as SchoolRow[]);
});

/** One school's rows, memoised per request/slug. */
const loadSchool = cache(async (schoolSlug: string): Promise<SchoolRow | null> => {
  return prisma.school
    .findFirst({
      where: { slug: schoolSlug, published: true, nectaResults: { not: null } },
      select: SCHOOL_SELECT,
    })
    .catch(() => null);
});

function toRow(school: SchoolRow, result: NectaResult): ResultRow {
  return {
    slug: school.slug,
    name: school.name,
    region: school.region,
    district: school.district,
    result,
  };
}

/** Distinct years with result counts by exam type, newest year first. */
export async function getResultYears(): Promise<YearSummary[]> {
  return (await getResultsOverview()).years;
}

/** Years overview plus totals, computed from a single in-memory pass. */
export async function getResultsOverview(): Promise<ResultsOverview> {
  const schools = await loadAllSchools();
  const byYear = new Map<number, YearSummary>();
  let totalResults = 0;

  for (const school of schools) {
    for (const result of parseResults(school.nectaResults)) {
      totalResults++;
      let summary = byYear.get(result.year);
      if (!summary) {
        summary = { year: result.year, total: 0, csee: 0, acsee: 0 };
        byYear.set(result.year, summary);
      }
      summary.total++;
      if (result.type === 'csee') summary.csee++;
      else if (result.type === 'acsee') summary.acsee++;
    }
  }

  const years = [...byYear.values()].sort((a, b) => b.year - a.year);
  return { years, totalResults, totalSchools: schools.length };
}

/** Years that currently have at least one result, descending. */
export async function plausibleYears(): Promise<number[]> {
  return (await getResultYears()).map((y) => y.year);
}

/**
 * Paginated results for one year, optionally limited to a single exam type.
 * Rows are ordered by school name (A–Z), then exam type.
 */
export async function getResultsForYear(
  year: number,
  type?: string,
  page = 1,
): Promise<YearResults> {
  const schools = await loadAllSchools();
  const matched: ResultRow[] = [];
  const counts = { all: 0, csee: 0, acsee: 0 };

  for (const school of schools) {
    for (const result of parseResults(school.nectaResults)) {
      if (result.year !== year) continue;
      counts.all++;
      if (result.type === 'csee') counts.csee++;
      else if (result.type === 'acsee') counts.acsee++;
      if (type && result.type !== type) continue;
      matched.push(toRow(school, result));
    }
  }

  matched.sort(
    (a, b) => a.name.localeCompare(b.name) || a.result.type.localeCompare(b.result.type),
  );

  const total = matched.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, Math.trunc(page) || 1), totalPages);
  const items = matched.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return { items, total, page: safePage, totalPages, counts };
}

/** Every result for one school (all years/types), newest first. */
export async function getSchoolResults(schoolSlug: string): Promise<ResultRow[]> {
  const school = await loadSchool(schoolSlug);
  if (!school) return [];
  return parseResults(school.nectaResults).map((result) => toRow(school, result));
}

/** One school's result for an exact year + type, or null. */
export async function getSchoolResult(
  year: number,
  type: string,
  schoolSlug: string,
): Promise<ResultRow | null> {
  const rows = await getSchoolResults(schoolSlug);
  return rows.find((row) => row.result.year === year && row.result.type === type) ?? null;
}

/** Regions (with result counts) that sat a given exam type in a given year. */
export async function getResultRegions(
  year: number,
  type: string,
): Promise<{ region: string; count: number }[]> {
  const schools = await loadAllSchools();
  const byRegion = new Map<string, number>();
  for (const school of schools) {
    for (const result of parseResults(school.nectaResults)) {
      if (result.year !== year || result.type !== type) continue;
      const region = school.region || 'Unknown';
      byRegion.set(region, (byRegion.get(region) ?? 0) + 1);
    }
  }
  return [...byRegion.entries()]
    .map(([region, count]) => ({ region, count }))
    .sort((a, b) => b.count - a.count || a.region.localeCompare(b.region));
}

/**
 * Every school in one region that sat a given exam type in a given year,
 * ranked best-first by centre GPA (lower is better). Schools with no usable
 * GPA sort last, then by name. No paid placement and no invented scores.
 */
export async function getResultsByRegion(
  year: number,
  type: string,
  region: string,
): Promise<{ items: ResultRow[]; total: number; ranked: number }> {
  const schools = await loadAllSchools();
  const matched: ResultRow[] = [];
  for (const school of schools) {
    if (school.region.toLowerCase() !== region.toLowerCase()) continue;
    for (const result of parseResults(school.nectaResults)) {
      if (result.year !== year || result.type !== type) continue;
      matched.push(toRow(school, result));
    }
  }

  const ranked = matched.filter((r) => r.result.gpa !== null).length;
  matched.sort((a, b) => {
    const ag = a.result.gpa;
    const bg = b.result.gpa;
    if (ag === null && bg === null) return a.name.localeCompare(b.name);
    if (ag === null) return 1;
    if (bg === null) return -1;
    return ag - bg || a.name.localeCompare(b.name);
  });

  return { items: matched, total: matched.length, ranked };
}

