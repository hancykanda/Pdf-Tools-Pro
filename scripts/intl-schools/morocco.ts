/**
 * Import Moroccan public schools from the official data.gov.ma open-data
 * portal (MENPS, July 2026 XLSX files, ODbL licence).
 *
 * Source datasets (resolved via the CKAN API at
 * https://data.gov.ma/data/api/3/action/package_search?fq=groups:education):
 *   - Primaire  (public): 7,963 rows
 *   - Collégial (public): 2,401 rows
 *   - Qualifiant (public): 1,653 rows
 *   - Privé (July 2026): 6,387 rows — SKIPPED because the file has no
 *     level/cycle column, and the importer must not guess a school type.
 *
 * Only source-published directory facts are imported: name, French address,
 * commune, province/prefecture, region, public level, and source URL.
 * No contacts, images, exam results, videos, ratings or descriptions exist in
 * the source and none are invented here.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/intl-schools/morocco.ts            # dry run
 *   npx tsx scripts/intl-schools/morocco.ts --apply    # write to DB
 */
import { PrismaClient } from '@prisma/client';
import * as XLSX from 'xlsx';
import { slugify } from '../../src/lib/slug';

const APPLY = process.argv.includes('--apply');
const CKAN_BASE = 'https://data.gov.ma/data';
const BATCH_SIZE = 25;

type AllowedType =
  | 'Nursery & Primary'
  | 'Secondary'
  | 'Vocational'
  | 'University'
  | 'International'
  | 'Boarding'
  | 'Religious';

type Dataset = {
  key: string;
  levelLabel: string;
  type: AllowedType;
  datasetName: string;
  resourceId: string;
  downloadUrl: string;
  sourceUrl: string;
};

// July 2026 resources, verified through the CKAN API. Each type is taken
// directly from the dataset's explicitly stated level; `tagline` keeps the
// raw source level/type wording.
const DATASETS: Dataset[] = [
  {
    key: 'primaire',
    levelLabel: 'Primaire (public)',
    type: 'Nursery & Primary',
    datasetName: 'liste-des-etablissements-publics-primaire',
    resourceId: 'f98bdb47-19a8-4f4d-8407-ae08b56305d5',
    downloadUrl:
      'https://data.gov.ma/data/fr/dataset/4de8f7dc-c536-44e8-93a8-3efd2aca2c52/resource/f98bdb47-19a8-4f4d-8407-ae08b56305d5/download/etablissements_publics_primaire_juillet-2026.xlsx',
    sourceUrl:
      'https://data.gov.ma/data/fr/dataset/liste-des-etablissements-publics-primaire/resource/f98bdb47-19a8-4f4d-8407-ae08b56305d5',
  },
  {
    key: 'collegial',
    levelLabel: 'Collégial (public)',
    type: 'Secondary',
    datasetName: 'liste-de-etablissements-publics-collegial',
    resourceId: 'e13f4f7f-054e-4186-8197-bccf1bb251d2',
    downloadUrl:
      'https://data.gov.ma/data/fr/dataset/93f014c7-2b83-4fe9-b06b-48364bc8e8e8/resource/e13f4f7f-054e-4186-8197-bccf1bb251d2/download/etablissements_publics_collegial_juillet-2026.xlsx',
    sourceUrl:
      'https://data.gov.ma/data/fr/dataset/liste-de-etablissements-publics-collegial/resource/e13f4f7f-054e-4186-8197-bccf1bb251d2',
  },
  {
    key: 'qualifiant',
    levelLabel: 'Qualifiant (public)',
    type: 'Secondary',
    datasetName: 'liste-des-etablissements-publics-qualifiants',
    resourceId: '3ce45071-bbb1-49b4-b8b3-00065c3a0f2e',
    downloadUrl:
      'https://data.gov.ma/data/fr/dataset/17805f1b-6d88-41d5-ace9-bf0e4007e51f/resource/3ce45071-bbb1-49b4-b8b3-00065c3a0f2e/download/etablissement_publics_qualifiant_juillet-2026.xlsx',
    sourceUrl:
      'https://data.gov.ma/data/fr/dataset/liste-des-etablissements-publics-qualifiants/resource/3ce45071-bbb1-49b4-b8b3-00065c3a0f2e',
  },
];

type SchoolCreate = {
  slug: string;
  name: string;
  type: AllowedType;
  country: string;
  region: string;
  district: string | null;
  address: string | null;
  tagline: string;
  sourceUrl: string;
  published: boolean;
  verified: boolean;
};

type SourceRow = {
  NOM_ETABL?: unknown;
  NOM_ETABA?: unknown;
  AdresseL?: unknown;
  AdresseA?: unknown;
  LL_COM?: unknown;
  LL_PROV?: unknown;
  LL_REG?: unknown;
};

function text(value: unknown): string {
  if (value == null) return '';
  if (value instanceof Date) return '';
  return String(value).replace(/\s+/g, ' ').trim();
}

async function download(url: string): Promise<Buffer> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(60_000),
        headers: { 'User-Agent': 'ZevPdfSchoolDirectoryImporter/1.0 (data.gov.ma ODbL attribution)' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000 || buf[0] !== 0x50 || buf[1] !== 0x4b) {
        throw new Error(`Unexpected non-XLSX response from ${url}`);
      }
      return buf;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await new Promise((r) => setTimeout(r, attempt * 1000));
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Failed to download ${url}`);
}

function parseRows(buf: Buffer): SourceRow[] {
  const wb = XLSX.read(buf, { type: 'buffer', cellDates: true });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) return [];
  const sheet = wb.Sheets[sheetName];
  return XLSX.utils.sheet_to_json<SourceRow>(sheet, { defval: '' });
}

async function main() {
  console.log(`Morocco school import (${APPLY ? 'APPLY' : 'dry run'})`);
  const seen = new Set<string>();
  const schools: SchoolCreate[] = [];
  const stats = {
    downloadedRows: 0,
    malformedDateNames: 0,
    emptyNames: 0,
    duplicateSlugs: 0,
    byDataset: {} as Record<string, number>,
    byType: {} as Record<string, number>,
  };

  for (const ds of DATASETS) {
    console.log(`Fetching ${ds.datasetName} (${ds.resourceId})...`);
    const buf = await download(ds.downloadUrl);
    const rows = parseRows(buf);
    stats.downloadedRows += rows.length;
    let added = 0;

    for (const row of rows) {
      // A few source rows contain an Excel date in NOM_ETABL (e.g. "11 يناير"
      // was auto-converted to a date). There is no usable Latin name to slug,
      // so skip rather than invent one.
      if (row.NOM_ETABL instanceof Date) {
        stats.malformedDateNames++;
        continue;
      }
      const name = text(row.NOM_ETABL);
      if (!name) {
        stats.emptyNames++;
        continue;
      }
      const baseSlug = slugify(name);
      if (!baseSlug) {
        stats.emptyNames++;
        continue;
      }
      const slug = `${baseSlug}-morocco`;
      if (seen.has(slug)) {
        stats.duplicateSlugs++;
        continue;
      }
      seen.add(slug);

      const region = text(row.LL_REG);
      if (!region) continue;

      // Schema has region/district/address (no city column), so preserve all
      // source location facts: LL_REG -> region, LL_PROV -> district, and
      // AdresseL + LL_COM (commune/city) -> address.
      const street = text(row.AdresseL);
      const commune = text(row.LL_COM);
      const province = text(row.LL_PROV);
      const address = [street, commune].filter(Boolean).join(', ') || null;

      const school: SchoolCreate = {
        slug,
        name,
        type: ds.type,
        country: 'Morocco',
        region,
        district: province || null,
        address,
        tagline: ds.levelLabel,
        sourceUrl: ds.sourceUrl,
        published: true,
        verified: false,
      };
      schools.push(school);
      added++;
      stats.byType[ds.type] = (stats.byType[ds.type] || 0) + 1;
    }

    stats.byDataset[ds.key] = added;
    console.log(`  rows=${rows.length} imported=${added}`);
  }

  console.log('\nSummary:');
  console.log(`  source rows total: ${stats.downloadedRows}`);
  console.log(`  unique schools prepared: ${schools.length}`);
  console.log(`  skipped malformed date names: ${stats.malformedDateNames}`);
  console.log(`  skipped empty/invalid names: ${stats.emptyNames}`);
  console.log(`  skipped duplicate slugs: ${stats.duplicateSlugs}`);
  console.log(`  by dataset: ${JSON.stringify(stats.byDataset)}`);
  console.log(`  by type: ${JSON.stringify(stats.byType)}`);
  console.log(`  private July 2026 file: not imported (no level/cycle column in source)`);

  if (schools.length > 0) {
    console.log('  sample:', JSON.stringify(schools[0], null, 2));
  }

  if (!APPLY) {
    console.log('\nDry run complete. Re-run with --apply to write to the database.');
    return;
  }

  const prisma = new PrismaClient();
  let written = 0;
  try {
    for (let i = 0; i < schools.length; i += BATCH_SIZE) {
      const batch = schools.slice(i, i + BATCH_SIZE);
      await prisma.$transaction(
        batch.map((school) =>
          prisma.school.upsert({
            where: { slug: school.slug },
            create: school,
            update: {},
          }),
        ),
      );
      written += batch.length;
      if (written % 500 === 0 || written === schools.length) {
        console.log(`  upserted ${written}/${schools.length}`);
      }
    }
    console.log(`\nApplied: ${written} Morocco school rows upserted (update:{} keeps re-runs idempotent).`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
