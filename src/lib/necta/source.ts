import { promises as fs } from 'node:fs';
import path from 'node:path';
import { prisma } from '@/lib/prisma';

/**
 * NECTA results source.
 *
 * NECTA publishes results as web pages / PDFs, not a public JSON API.
 * This loader accepts either:
 *   1. `NECTA_RESULTS_FEED_URL` — a JSON feed (POST/GET) returning
 *      `{ standard4: raw[], form2: raw[] }` or a raw array; or
 *   2. local files `data/necta/{year}/standard-4.json` and `form-2.json`
 *      (same shapes, usually converted from NECTA's published results).
 *
 * Raw records may use NECTA-style keys (REGION, DISTRICT, SCHOOL, CANDIDATE,
 * NAME, SEX, DIVISION, POINTS, SUBJECTS) or our camelCase schema; both are
 * normalised below.
 */

export interface Standard4Raw {
  examYear: number;
  regionCode: string;
  regionName: string;
  districtCode: string;
  districtName: string;
  schoolCode: string;
  schoolName: string;
  candidateNumber: string;
  studentName: string;
  gender: string;
  division: string;
  points: number;
  subjects: Record<string, string>;
}

export type Form2Raw = Standard4Raw;

const DATA_ROOT = path.resolve(process.cwd(), 'data', 'necta');

type LooseRecord = Record<string, unknown>;

function str(rec: LooseRecord, ...keys: string[]): string {
  for (const k of keys) {
    const v = rec[k] ?? rec[k.toUpperCase()] ?? rec[k.toLowerCase()];
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (typeof v === 'number') return String(v);
  }
  return '';
}

function num(rec: LooseRecord, fallback = 0): number {
  const v = rec.points ?? rec.POINTS ?? rec.Points;
  const n = typeof v === 'number' ? v : parseInt(String(v ?? ''), 10);
  return Number.isFinite(n) ? n : fallback;
}

function slugCode(value: string, fallback: string) {
  return value
    ? value.replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toUpperCase()
    : fallback;
}

/** Normalise one raw record; returns null when the candidate number is missing. */
export function normalizeRecord(raw: LooseRecord, year: number, index: number): Standard4Raw | null {
  const regionName = str(raw, 'regionName', 'region', 'REGION');
  const districtName = str(raw, 'districtName', 'district', 'DISTRICT');
  const schoolName = str(raw, 'schoolName', 'school', 'SCHOOL', 'centreName');
  const candidateNumber = str(raw, 'candidateNumber', 'candidate', 'CANDIDATE', 'cno', 'indexNumber');
  const studentName = str(raw, 'studentName', 'name', 'NAME', 'candidateName');
  if (!candidateNumber || !studentName) return null;

  let subjects: Record<string, string> = {};
  const rawSubjects = raw.subjects ?? raw.SUBJECTS ?? raw.subjectGrades;
  if (typeof rawSubjects === 'string') {
    try { subjects = JSON.parse(rawSubjects) as Record<string, string>; } catch { subjects = {}; }
  } else if (rawSubjects && typeof rawSubjects === 'object') {
    subjects = rawSubjects as Record<string, string>;
  }

  const regionCode = slugCode(str(raw, 'regionCode', 'regionCodeSlug'), slugCode(regionName, `REG-${index}`));
  const districtCode = slugCode(str(raw, 'districtCode'), slugCode(districtName, `DIST-${index}`));
  const schoolCode = slugCode(str(raw, 'schoolCode', 'schoolId'), slugCode(schoolName, `SCH-${index}`));

  return {
    examYear: year,
    regionCode,
    regionName: regionName || regionCode,
    districtCode,
    districtName: districtName || districtCode,
    schoolCode,
    schoolName: schoolName || schoolCode,
    candidateNumber,
    studentName,
    gender: str(raw, 'gender', 'sex', 'SEX') || 'U',
    division: str(raw, 'division', 'div', 'DIVISION') || '0',
    points: num(raw),
    subjects,
  };
}

async function readLocal(year: number, kind: 'standard-4' | 'form-2'): Promise<LooseRecord[]> {
  const file = path.join(DATA_ROOT, String(year), `${kind}.json`);
  try {
    const raw = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) return parsed as LooseRecord[];
    if (parsed && typeof parsed === 'object' && Array.isArray((parsed as LooseRecord).results)) {
      return (parsed as LooseRecord).results as LooseRecord[];
    }
    return [];
  } catch {
    return [];
  }
}

async function readFeed(year: number, kind: 'standard-4' | 'form-2'): Promise<LooseRecord[]> {
  const url = process.env.NECTA_RESULTS_FEED_URL;
  if (!url) return [];
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(process.env.NECTA_RESULTS_FEED_KEY
          ? { authorization: `Bearer ${process.env.NECTA_RESULTS_FEED_KEY}` }
          : {}),
      },
      body: JSON.stringify({ year, exam: kind }),
      signal: AbortSignal.timeout(120_000),
    });
    if (!res.ok) throw new Error(`NECTA feed ${res.status}`);
    const parsed = (await res.json()) as unknown;
    if (Array.isArray(parsed)) return parsed as LooseRecord[];
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as LooseRecord;
      const key = kind === 'standard-4' ? 'standard4' : 'form2';
      const list = obj[key] ?? obj.results ?? obj.data;
      if (Array.isArray(list)) return list as LooseRecord[];
    }
  } catch (err) {
    console.error('[necta] feed read failed:', err instanceof Error ? err.message : err);
  }
  return [];
}

export async function fetchStandard4(year: number): Promise<Standard4Raw[]> {
  const feed = await readFeed(year, 'standard-4');
  const rows = feed.length ? feed : await readLocal(year, 'standard-4');
  return rows
    .map((r, i) => normalizeRecord(r, year, i))
    .filter((r): r is Standard4Raw => r !== null);
}

export async function fetchForm2(year: number): Promise<Form2Raw[]> {
  const feed = await readFeed(year, 'form-2');
  const rows = feed.length ? feed : await readLocal(year, 'form-2');
  return rows
    .map((r, i) => normalizeRecord(r, year, i))
    .filter((r): r is Form2Raw => r !== null);
}

export async function upsertStandard4(records: Standard4Raw[]): Promise<number> {
  let count = 0;
  for (const r of records) {
    await prisma.nectaResultStandard4.upsert({
      where: {
        examYear_regionCode_districtCode_schoolCode_candidateNumber: {
          examYear: r.examYear,
          regionCode: r.regionCode,
          districtCode: r.districtCode,
          schoolCode: r.schoolCode,
          candidateNumber: r.candidateNumber,
        },
      },
      create: r,
      update: {
        regionName: r.regionName,
        districtName: r.districtName,
        schoolName: r.schoolName,
        studentName: r.studentName,
        gender: r.gender,
        division: r.division,
        points: r.points,
        subjects: r.subjects,
      },
    });
    count++;
  }
  return count;
}

export async function upsertForm2(records: Form2Raw[]): Promise<number> {
  let count = 0;
  for (const r of records) {
    await prisma.nectaResultForm2.upsert({
      where: {
        examYear_regionCode_districtCode_schoolCode_candidateNumber: {
          examYear: r.examYear,
          regionCode: r.regionCode,
          districtCode: r.districtCode,
          schoolCode: r.schoolCode,
          candidateNumber: r.candidateNumber,
        },
      },
      create: r,
      update: {
        regionName: r.regionName,
        districtName: r.districtName,
        schoolName: r.schoolName,
        studentName: r.studentName,
        gender: r.gender,
        division: r.division,
        points: r.points,
        subjects: r.subjects,
      },
    });
    count++;
  }
  return count;
}
