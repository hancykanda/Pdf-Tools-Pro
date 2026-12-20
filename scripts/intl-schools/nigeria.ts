/**
 * Import basic school directory entries for Nigeria from the official NEDI
 * public API (Federal Ministry of Education).
 *
 * The API only publishes name, level/type, ownership, state and LGA. It does
 * NOT publish contacts, exam results or media, so none of those fields are
 * populated here.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx --yes tsx scripts/intl-schools/nigeria.ts            # dry run
 *   npx --yes tsx scripts/intl-schools/nigeria.ts --apply    # write to DB
 *
 * Optional:
 *   --states=Abia,Lagos   restrict to specific states (debugging only)
 */
import { PrismaClient } from '@prisma/client';
import { slugify } from '../../src/lib/slug';

const APPLY = process.argv.includes('--apply');
const STATES_ARG = process.argv.find((a) => a.startsWith('--states='))?.split('=')[1];

const API_BASE = 'https://nedidata.education.gov.ng/api/v1/dimensions/schools';
const GEO_URL = 'https://nedidata.education.gov.ng/api/v1/dimensions/geography';

// The API rejects limit > 5000. page/offset/skip are ignored by the API, so a
// capped state response is split by LGA instead of paged (see docs).
const PAGE_LIMIT = 5000;
const FETCH_TIMEOUT_MS = 30_000;
const MAX_RETRIES = 3;
const STATE_CONCURRENCY = 3;
const DB_WRITE_CONCURRENCY = 5;
const REQUEST_DELAY_MS = 100;
const MAX_VARCHAR = 191; // MySQL String columns are VARCHAR(191)
const SLUG_SUFFIX = '-nigeria';

/** All 36 Nigerian states + the Federal Capital Territory (API name). */
const STATES = [
  'Abia',
  'Abuja Federal Capital Territory',
  'Adamawa',
  'Akwa Ibom',
  'Anambra',
  'Bauchi',
  'Bayelsa',
  'Benue',
  'Borno',
  'Cross River',
  'Delta',
  'Ebonyi',
  'Edo',
  'Ekiti',
  'Enugu',
  'Gombe',
  'Imo',
  'Jigawa',
  'Kaduna',
  'Kano',
  'Katsina',
  'Kebbi',
  'Kogi',
  'Kwara',
  'Lagos',
  'Nasarawa',
  'Niger',
  'Ogun',
  'Ondo',
  'Osun',
  'Oyo',
  'Plateau',
  'Rivers',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

type ApiSchool = {
  institution_key?: string | null;
  institution_name?: string | null;
  institution_type?: string | null;
  institution_level?: string | null;
  ownership_type?: string | null;
  state?: string | null;
  lga?: string | null;
};

type GeoResponse = {
  states?: Array<{ state: string }>;
  lgas?: Array<{ lga: string; state: string }>;
};

type FetchedRow = { row: ApiSchool; sourceUrl: string };

type Candidate = {
  slug: string;
  name: string;
  type: string;
  region: string;
  district: string | null;
  tagline: string | null;
  sourceUrl: string;
};

const SCHOOL_TYPES = [
  'Nursery & Primary',
  'Secondary',
  'Vocational',
  'University',
  'International',
  'Boarding',
  'Religious',
] as const;

type SchoolType = (typeof SCHOOL_TYPES)[number];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson<T>(url: string): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          accept: 'application/json',
          'user-agent': 'ZevPdfSchoolDirectoryImport/1.0 (+https://zevpdf.com)',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      const data = (await res.json()) as T;
      await sleep(REQUEST_DELAY_MS);
      return data;
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_RETRIES - 1) {
        await sleep(700 * 2 ** attempt + Math.floor(Math.random() * 250));
      }
    }
  }
  const message = lastErr instanceof Error ? lastErr.message : String(lastErr);
  throw new Error(`Fetch failed for ${url}: ${message}`);
}

let lgasByStatePromise: Promise<Record<string, string[]>> | null = null;
function getLgasByState(): Promise<Record<string, string[]>> {
  if (!lgasByStatePromise) {
    lgasByStatePromise = fetchJson<GeoResponse>(GEO_URL).then((geo) => {
      const map: Record<string, string[]> = {};
      for (const entry of geo.lgas ?? []) {
        if (!entry.state || !entry.lga) continue;
        (map[entry.state] ??= []).push(entry.lga);
      }
      return map;
    });
  }
  return lgasByStatePromise;
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function rawCombo(row: ApiSchool): string {
  return `type=${row.institution_type ?? 'null'} / level=${row.institution_level ?? 'null'} / ownership=${row.ownership_type ?? 'null'}`;
}

/**
 * Map only levels the API explicitly states. `PVT`, `PRIVATE`, `PUBLIC` etc.
 * are ownership markers, never levels. Anything else returns null and the row
 * is skipped.
 */
function mapSchoolType(row: ApiSchool): SchoolType | null {
  const values = [row.institution_type, row.institution_level]
    .map((v) => cleanText(v).toUpperCase())
    .filter(Boolean)
    .filter((v) => !['PRIVATE', 'PUBLIC', 'PVT', 'GOVERNMENT', 'FEDERAL', 'STATE', 'LOCAL'].includes(v));

  if (values.length === 0) return null;

  const has = (re: RegExp) => values.some((v) => re.test(v));

  if (has(/^(PRE[\s/-]*PRIMARY|PRE[\s/-]*PRY|NURSERY|PRIMARY|PRY|EARLY[\s/-]*CHILDHOOD|ECCDE|KINDERGARTEN)$/)) {
    return 'Nursery & Primary';
  }
  if (has(/^(JSS|SSS|JUNIOR[\s/-]*SECONDARY|SENIOR[\s/-]*SECONDARY|SECONDARY|JSS[\s/-]*SSS)$/)) {
    return 'Secondary';
  }
  if (has(/^(VOCATIONAL|TECHNICAL|TVET|VOCATIONAL[\s/-]*TECHNICAL)$/)) return 'Vocational';
  if (has(/^(UNIVERSITY|TERTIARY|POLYTECHNIC|COLLEGE[\s/-]*OF[\s/-]*EDUCATION)$/)) return 'University';
  if (has(/^INTERNATIONAL$/)) return 'International';
  if (has(/^(BOARDING|BOARDING[\s/-]*SCHOOL)$/)) return 'Boarding';
  if (has(/^(RELIGIOUS|FAITH[\s/-]*BASED)$/)) return 'Religious';

  return null;
}

function buildTagline(row: ApiSchool): string | null {
  const parts: string[] = [];
  const type = cleanText(row.institution_type);
  const level = cleanText(row.institution_level);
  const ownership = cleanText(row.ownership_type);
  if (ownership) parts.push(`Ownership: ${ownership}`);
  if (type) parts.push(`Type: ${type}`);
  if (level) parts.push(`Level: ${level}`);
  return parts.length ? parts.join(' · ') : null;
}

function buildStateUrl(state: string): string {
  return `${API_BASE}?state=${encodeURIComponent(state)}&limit=${PAGE_LIMIT}`;
}

function buildLgaUrl(state: string, lga: string): string {
  return `${API_BASE}?state=${encodeURIComponent(state)}&lga=${encodeURIComponent(lga)}&limit=${PAGE_LIMIT}`;
}

async function fetchStateRows(
  state: string,
  warnings: string[],
): Promise<{ rows: FetchedRow[]; splitByLga: boolean; lgaCount: number }> {
  const stateUrl = buildStateUrl(state);
  const first = await fetchJson<ApiSchool[]>(stateUrl);
  if (!Array.isArray(first)) throw new Error(`Unexpected non-array response for ${state}`);

  // Complete response: no pagination needed.
  if (first.length < PAGE_LIMIT) {
    return { rows: first.map((row) => ({ row, sourceUrl: stateUrl })), splitByLga: false, lgaCount: 0 };
  }

  // The API caps at PAGE_LIMIT and ignores page/offset; split by LGA to get
  // full coverage for states with more schools than the cap.
  const lgasByState = await getLgasByState();
  const lgas = lgasByState[state] ?? [];
  if (lgas.length === 0) {
    warnings.push(`${state}: hit ${PAGE_LIMIT} cap and no LGAs found in geography endpoint; using capped state response`);
    return { rows: first.map((row) => ({ row, sourceUrl: stateUrl })), splitByLga: false, lgaCount: 0 };
  }

  const rows: FetchedRow[] = [];
  let failedLgas = 0;
  for (const lga of lgas) {
    const url = buildLgaUrl(state, lga);
    try {
      const lgaRows = await fetchJson<ApiSchool[]>(url);
      if (!Array.isArray(lgaRows)) throw new Error('Unexpected non-array response');
      if (lgaRows.length >= PAGE_LIMIT) {
        warnings.push(`${state}/${lga}: returned ${lgaRows.length} rows (API cap reached; possible truncation)`);
      }
      for (const row of lgaRows) rows.push({ row, sourceUrl: url });
    } catch (err) {
      failedLgas++;
      warnings.push(`${state}/${lga}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (failedLgas > 0) {
    // Preserve the capped state sample for visibility; dedupe by slug later.
    warnings.push(`${state}: ${failedLgas}/${lgas.length} LGA requests failed; merged capped state response as fallback`);
    for (const row of first) rows.push({ row, sourceUrl: stateUrl });
  }

  return { rows, splitByLga: true, lgaCount: lgas.length };
}

async function runWithConcurrency<T>(items: T[], limit: number, worker: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const idx = next++;
      await worker(items[idx]);
    }
  });
  await Promise.all(runners);
}

async function main(): Promise<void> {
  const selectedStates = STATES_ARG
    ? STATES_ARG.split(',').map((s) => s.trim()).filter(Boolean)
    : STATES;

  for (const state of selectedStates) {
    if (!STATES.includes(state)) {
      throw new Error(`Unknown state "${state}". Use API names, e.g. "Abuja Federal Capital Territory".`);
    }
  }

  console.log(`Nigeria (NEDI) school import — ${APPLY ? 'APPLY' : 'DRY RUN'} — ${selectedStates.length} states/territory`);

  const prisma = APPLY ? new PrismaClient() : null;

  let fetched = 0;
  let usable = 0;
  let skippedNoLevel = 0;
  let skippedNoName = 0;
  let duplicates = 0;
  let written = 0;
  let statesOk = 0;
  const errors: string[] = [];
  const warnings: string[] = [];
  const seenSlugs = new Set<string>();
  const typeCounts: Record<string, number> = {};
  const skippedCombos = new Map<string, number>();
  const allCombos = new Map<string, number>();
  const lgaSplitStates: string[] = [];

  try {
    await runWithConcurrency(selectedStates, STATE_CONCURRENCY, async (state) => {
      let result: { rows: FetchedRow[]; splitByLga: boolean; lgaCount: number };
      try {
        result = await fetchStateRows(state, warnings);
      } catch (err) {
        const msg = `${state}: ${err instanceof Error ? err.message : String(err)}`;
        errors.push(msg);
        console.error(`  [ERROR] ${msg}`);
        return;
      }

      statesOk++;
      if (result.splitByLga) lgaSplitStates.push(`${state} (${result.lgaCount} LGAs)`);

      let stateFetched = 0;
      let stateUsable = 0;
      let stateNoLevel = 0;
      let stateDup = 0;
      const toWrite: Candidate[] = [];

      for (const { row, sourceUrl } of result.rows) {
        stateFetched++;
        const combo = rawCombo(row);
        allCombos.set(combo, (allCombos.get(combo) ?? 0) + 1);

        const name = cleanText(row.institution_name).slice(0, MAX_VARCHAR);
        if (!name) {
          skippedNoName++;
          continue;
        }

        const type = mapSchoolType(row);
        if (!type) {
          skippedNoLevel++;
          stateNoLevel++;
          skippedCombos.set(combo, (skippedCombos.get(combo) ?? 0) + 1);
          continue;
        }

        const baseSlug = slugify(name);
        if (!baseSlug) {
          skippedNoName++;
          continue;
        }
        const slug = `${baseSlug.slice(0, MAX_VARCHAR - SLUG_SUFFIX.length)}${SLUG_SUFFIX}`;
        if (seenSlugs.has(slug)) {
          duplicates++;
          stateDup++;
          continue;
        }
        seenSlugs.add(slug);

        const region = (cleanText(row.state) || state).slice(0, MAX_VARCHAR);
        const district = cleanText(row.lga).slice(0, MAX_VARCHAR) || null;
        const tagline = buildTagline(row)?.slice(0, MAX_VARCHAR) ?? null;

        const candidate: Candidate = {
          slug,
          name,
          type,
          region,
          district,
          tagline,
          sourceUrl,
        };
        toWrite.push(candidate);
        stateUsable++;
        typeCounts[type] = (typeCounts[type] ?? 0) + 1;
      }

      fetched += stateFetched;
      usable += stateUsable;
      skippedNoLevel += stateNoLevel;
      duplicates += stateDup;

      let stateWritten = 0;
      if (APPLY && prisma) {
        let next = 0;
        const writers = Array.from({ length: Math.min(DB_WRITE_CONCURRENCY, toWrite.length) }, async () => {
          while (next < toWrite.length) {
            const c = toWrite[next++];
            await prisma.school.upsert({
              where: { slug: c.slug },
              create: {
                slug: c.slug,
                name: c.name,
                type: c.type,
                country: 'Nigeria',
                region: c.region,
                district: c.district,
                tagline: c.tagline,
                sourceUrl: c.sourceUrl,
                published: true,
                verified: false,
              },
              update: {},
            });
            stateWritten++;
          }
        });
        await Promise.all(writers);
        written += stateWritten;
      }

      console.log(
        `  ${state}: fetched=${stateFetched} usable=${stateUsable} skippedNoLevel=${stateNoLevel} dupSlug=${stateDup}` +
          (result.splitByLga ? ` [LGA-split ${result.lgaCount}]` : '') +
          (APPLY ? ` written=${stateWritten}` : ''),
      );
    });
  } finally {
    if (prisma) await prisma.$disconnect();
  }

  if (lgaSplitStates.length) {
    console.log(`States split by LGA (state request hit ${PAGE_LIMIT} cap): ${lgaSplitStates.join(', ')}`);
  }

  const typeSummary = SCHOOL_TYPES.map((t) => `${t}=${typeCounts[t] ?? 0}`).join(', ');
  console.log('\nSummary');
  console.log(`  states ok: ${statesOk}/${selectedStates.length}`);
  console.log(`  rows fetched: ${fetched}`);
  console.log(`  usable (deduped by slug): ${usable}`);
  console.log(`  skipped no usable level: ${skippedNoLevel}`);
  console.log(`  skipped blank name/slug: ${skippedNoName}`);
  console.log(`  skipped duplicate slug: ${duplicates}`);
  console.log(`  types: ${typeSummary}`);
  if (APPLY) console.log(`  written (upsert update:{}): ${written}`);
  else console.log('  dry run — nothing written (use --apply to write)');

  if (skippedCombos.size) {
    console.log('\nSkipped raw type/level/ownership combos (no usable level):');
    for (const [combo, count] of [...skippedCombos.entries()].sort((a, b) => b[1] - a[1])) {
      console.log(`  ${count}  ${combo}`);
    }
  }

  if (warnings.length) {
    console.log(`\nWarnings (${warnings.length}):`);
    for (const w of warnings) console.log(`  - ${w}`);
  }
  if (errors.length) {
    console.log(`\nErrors (${errors.length}):`);
    for (const e of errors) console.log(`  - ${e}`);
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
