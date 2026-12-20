/**
 * Import basic school directory entries for South Africa from the Department
 * of Basic Education (DBE) EMIS Masterlist (National.xlsx, Q3 2025).
 *
 * Source page:
 *   https://www.education.gov.za/Programmes/EMIS/EMISDownloads.aspx
 *
 * The EMIS masterlist publishes school name, province, district, phase/type,
 * sector and contacts. Its terms restrict email harvesting, so this importer
 * intentionally does NOT import email or phone. Coordinates in the source are
 * ignored (fields appear swapped). There are no centre-level exam results, no
 * images/videos and no facilities in the source, so those fields are untouched.
 *
 * Only names, province, district and a source-stated phase that maps exactly
 * to one of the directory's allowed types are imported. Rows with any other
 * phase/type (combined, intermediate, special needs, ECD, skills, etc.) have
 * the raw type recorded in `tagline` for diagnostics but are SKIPPED.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx --yes tsx scripts/intl-schools/south-africa.ts            # dry run
 *   npx --yes tsx scripts/intl-schools/south-africa.ts --apply    # write to DB
 *
 * Optional:
 *   --file=/path/to/National.xlsx   use a locally downloaded copy
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';
import { slugify } from '../../src/lib/slug';

const APPLY = process.argv.includes('--apply');
const FILE_ARG = process.argv.find((a) => a.startsWith('--file='))?.slice('--file='.length);

const SOURCE_PAGE = 'https://www.education.gov.za/Programmes/EMIS/EMISDownloads.aspx';
// Q3 2025 "National" workbook linked from the EMIS Downloads page (DNN LinkClick).
const SOURCE_FILE_URL =
  'https://www.education.gov.za/LinkClick.aspx?fileticket=cF64WfdfGD0%3d&tabid=466&portalid=0&mid=14616&forcedownload=true';
const FETCH_TIMEOUT_MS = 120_000;
const MAX_RETRIES = 3;
const REQUEST_DELAY_MS = 1_000;
const DB_WRITE_CONCURRENCY = 8;

const CACHE_FILE = path.join(os.tmpdir(), 'za-emis-national-q3-2025.xlsx');

const PROVINCE_NAMES: Record<string, string> = {
  EC: 'Eastern Cape',
  FS: 'Free State',
  GT: 'Gauteng',
  KZN: 'KwaZulu-Natal',
  LP: 'Limpopo',
  MP: 'Mpumalanga',
  NW: 'North West',
  NC: 'Northern Cape',
  WC: 'Western Cape',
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

type XlsxRow = {
  Official_Institution_Name?: unknown;
  Province?: unknown;
  EIDistrict?: unknown;
  Phase_PED?: unknown;
  Type_DoE?: unknown;
  Sector?: unknown;
  Status?: unknown;
  [key: string]: unknown;
};

type Candidate = {
  slug: string;
  name: string;
  type: SchoolType;
  region: string;
  district: string | null;
  sourceUrl: string;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function cleanText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

async function downloadWorkbook(): Promise<Buffer> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    try {
      const res = await fetch(SOURCE_FILE_URL, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
        headers: {
          accept:
            'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/octet-stream,*/*',
          'user-agent': 'ZevPdfSchoolDirectoryImport/1.0 (+https://zevpdf.com)',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`);
      const buf = Buffer.from(await res.arrayBuffer());
      // XLSX files are ZIP archives; reject HTML/error pages.
      if (buf.length < 4 || buf[0] !== 0x50 || buf[1] !== 0x4b) {
        throw new Error(`Expected XLSX (ZIP) but received ${buf.length} bytes of non-XLSX content`);
      }
      await sleep(REQUEST_DELAY_MS);
      return buf;
    } catch (err) {
      lastErr = err;
      if (attempt < MAX_RETRIES - 1) {
        await sleep(1_500 * 2 ** attempt + Math.floor(Math.random() * 300));
      }
    }
  }
  const message = lastErr instanceof Error ? lastErr.message : String(lastErr);
  throw new Error(`Failed to download ${SOURCE_FILE_URL}: ${message}`);
}

async function loadWorkbookBuffer(): Promise<Buffer> {
  if (FILE_ARG) {
    return readFile(FILE_ARG);
  }
  try {
    const cached = await readFile(CACHE_FILE);
    if (cached.length > 4 && cached[0] === 0x50 && cached[1] === 0x4b) {
      console.log(`Using cached workbook: ${CACHE_FILE}`);
      return cached;
    }
  } catch {
    // Not cached yet.
  }
  console.log(`Downloading National.xlsx politely from DBE EMIS page: ${SOURCE_PAGE}`);
  const buf = await downloadWorkbook();
  try {
    await mkdir(path.dirname(CACHE_FILE), { recursive: true });
    await writeFile(CACHE_FILE, buf);
  } catch {
    // Best-effort cache only.
  }
  return buf;
}

/**
 * Map only phases the source explicitly states and that correspond exactly to
 * an allowed directory type:
 *   PRIMARY SCHOOL   -> Nursery & Primary
 *   SECONDARY SCHOOL -> Secondary
 * Everything else (COMBINED SCHOOL, INTERMEDIATE SCHOOL, SPECIAL NEEDS
 * EDUCATION SCHOOL, SCHOOL OF SKILLS, ECD, HOSPITAL SCHOOL) is not guessed
 * and returns null so the row is skipped, with its raw type noted in tagline.
 */
function mapSchoolType(row: XlsxRow): SchoolType | null {
  const phase = cleanText(row.Phase_PED).toUpperCase();
  if (phase === 'PRIMARY SCHOOL') return 'Nursery & Primary';
  if (phase === 'SECONDARY SCHOOL') return 'Secondary';
  return null;
}

function rawTypeLabel(row: XlsxRow): string {
  const parts: string[] = [];
  const phase = cleanText(row.Phase_PED);
  const type = cleanText(row.Type_DoE);
  const sector = cleanText(row.Sector);
  if (type) parts.push(`Type: ${type}`);
  if (phase) parts.push(`Phase: ${phase}`);
  if (sector) parts.push(`Sector: ${sector}`);
  return parts.length ? parts.join(' · ') : 'unknown';
}

function rawCombo(row: XlsxRow): string {
  return `phase=${cleanText(row.Phase_PED) || 'null'} / type=${cleanText(row.Type_DoE) || 'null'}`;
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>,
): Promise<void> {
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
  console.log(`South Africa (DBE EMIS) school import — ${APPLY ? 'APPLY' : 'DRY RUN'}`);

  const buffer = await loadWorkbookBuffer();
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('Workbook has no sheets');
  const rows = XLSX.utils.sheet_to_json<XlsxRow>(workbook.Sheets[sheetName], {
    defval: '',
    raw: false,
  });

  console.log(`Source sheet "${sheetName}": ${rows.length} rows`);

  const prisma = APPLY ? new PrismaClient() : null;

  let fetched = 0;
  let usable = 0;
  let skippedNoName = 0;
  let skippedNoLevel = 0;
  let skippedUnknownProvince = 0;
  let duplicates = 0;
  let written = 0;
  const seenSlugs = new Set<string>();
  const typeCounts: Record<string, number> = {};
  const skippedCombos = new Map<string, number>();
  const skippedTaglines = new Map<string, number>();
  const candidates: Candidate[] = [];

  for (const row of rows) {
    fetched++;
    const name = cleanText(row.Official_Institution_Name);
    if (!name) {
      skippedNoName++;
      continue;
    }

    const type = mapSchoolType(row);
    if (!type) {
      skippedNoLevel++;
      // Keep the raw source type visible as a diagnostic tagline; the row is
      // deliberately not written because no allowed type matches exactly.
      const tagline = rawTypeLabel(row);
      skippedTaglines.set(tagline, (skippedTaglines.get(tagline) ?? 0) + 1);
      skippedCombos.set(rawCombo(row), (skippedCombos.get(rawCombo(row)) ?? 0) + 1);
      continue;
    }

    const baseSlug = slugify(name);
    if (!baseSlug) {
      skippedNoName++;
      continue;
    }
    const slug = `${baseSlug}-south-africa`;
    if (seenSlugs.has(slug)) {
      duplicates++;
      continue;
    }

    const provinceCode = cleanText(row.Province).toUpperCase();
    const region = PROVINCE_NAMES[provinceCode] ?? cleanText(row.Province);
    if (!region) {
      skippedUnknownProvince++;
      continue;
    }
    if (!PROVINCE_NAMES[provinceCode]) {
      skippedUnknownProvince++;
      console.warn(`  [WARN] Unknown province code "${provinceCode}" for "${name}" — skipped`);
      continue;
    }

    seenSlugs.add(slug);
    const district = cleanText(row.EIDistrict) || null;

    candidates.push({
      slug,
      name,
      type,
      region,
      district,
      sourceUrl: SOURCE_PAGE,
    });
    usable++;
    typeCounts[type] = (typeCounts[type] ?? 0) + 1;
  }

  try {
    if (APPLY && prisma) {
      let next = 0;
      const writers = Array.from({ length: Math.min(DB_WRITE_CONCURRENCY, candidates.length) }, async () => {
        while (next < candidates.length) {
          const c = candidates[next++];
          await prisma.school.upsert({
            where: { slug: c.slug },
            create: {
              slug: c.slug,
              name: c.name,
              type: c.type,
              country: 'South Africa',
              region: c.region,
              district: c.district,
              sourceUrl: c.sourceUrl,
              published: true,
              verified: false,
            },
            // Idempotent: never overwrite existing/owner-enriched records.
            update: {},
          });
          written++;
        }
      });
      await Promise.all(writers);
    }
  } finally {
    if (prisma) await prisma.$disconnect();
  }

  const typeSummary = SCHOOL_TYPES.map((t) => `${t}=${typeCounts[t] ?? 0}`).join(', ');
  console.log('\nSummary');
  console.log(`  rows fetched: ${fetched}`);
  console.log(`  usable (deduped by slug): ${usable}`);
  console.log(`  skipped no usable level (raw type in tagline): ${skippedNoLevel}`);
  console.log(`  skipped blank name/slug: ${skippedNoName}`);
  console.log(`  skipped unknown province: ${skippedUnknownProvince}`);
  console.log(`  skipped duplicate slug: ${duplicates}`);
  console.log(`  types: ${typeSummary}`);
  if (APPLY) console.log(`  written (upsert update:{}): ${written}`);
  else console.log('  dry run — nothing written (use --apply to write)');

  if (skippedCombos.size) {
    console.log('\nSkipped raw phase/type combos (no exact allowed type):');
    for (const [combo, count] of [...skippedCombos.entries()].sort((a, b) => b[1] - a[1])) {
      console.log(`  ${count}  ${combo}`);
    }
  }
  if (skippedTaglines.size) {
    console.log('\nSkipped rows diagnostics (raw type tagline — not written):');
    for (const [tagline, count] of [...skippedTaglines.entries()].sort((a, b) => b[1] - a[1])) {
      console.log(`  ${count}  ${tagline}`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
