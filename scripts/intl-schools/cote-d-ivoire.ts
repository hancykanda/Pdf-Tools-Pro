/**
 * Import basic school directory entries for Côte d'Ivoire from the three
 * official DESPS 2021–2022 PDF lists published by the Ministry of National
 * Education on:
 *
 *   https://www.education.gouv.ci/index.php/Reseaux/etablissement
 *
 * The page is titled "Etablissements secondaires" and links three PDFs:
 *   - fichier_12.pdf: LISTE DES COLLEGES PUBLICS (secondary)
 *   - fichier_13.pdf: LISTE DES LYCEES PUBLICS   (secondary)
 *   - fichier_11.pdf: Liste des établissements privés (secondary/private)
 *
 * The PDFs publish only establishment name, administrative location hierarchy
 * (Région, Département, Sous-Préfecture, Commune, Localité, quartier), DRENA,
 * Milieu (Urbain/Rural), Statut (Public/Privé) and Regime (Mixte/Fille/Garçon).
 * There are no contacts, website, coordinates, exam results or media in the
 * source, and none are invented here. Phone/email/logo/cover/gallery/facilities/
 * exam-result/video fields are never populated.
 *
 * The DECO ranking PDF form linked elsewhere on the site returns a blank PDF
 * and is ignored.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/intl-schools/cote-d-ivoire.ts            # dry run
 *   npx tsx scripts/intl-schools/cote-d-ivoire.ts --apply    # write to DB
 *
 * Extraction uses `pdftotext -tsv` (poppler-utils), checked at runtime.
 */
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { PrismaClient } from '@prisma/client';
import { slugify } from '../../src/lib/slug';

const execFileAsync = promisify(execFile);

const APPLY = process.argv.includes('--apply');
const SOURCE_PAGE = 'https://www.education.gouv.ci/index.php/Reseaux/etablissement';
const COUNTRY = "Côte d'Ivoire";
const SLUG_SUFFIX = '-cote-d-ivoire';
const MAX_VARCHAR = 191;
const BATCH_SIZE = 25;

type AllowedType =
  | 'Nursery & Primary'
  | 'Secondary'
  | 'Vocational'
  | 'University'
  | 'International'
  | 'Boarding'
  | 'Religious';

type PdfSource = {
  url: string;
  title: string;
  fileName: string;
};

type TsvWord = {
  page: number;
  left: number;
  top: number;
  text: string;
};

type ParsedRow = {
  code: string;
  name: string;
  region: string;
  dept: string;
  souspref: string;
  commune: string;
  localite: string;
  quartier: string;
  drena: string;
  milieu: string;
  statut: string;
  regime: string;
};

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

// Column x boundaries (points) measured from the pdftotext TSV geometry of the
// DESPS Excel-exported PDFs. Two layouts exist:
//   A: fichier_11 / fichier_12 (Code_DSPS starts at x≈105)
//   B: fichier_13              (Code_DSPS starts at x≈117)
// Columns: year, code, region, dept, souspref, commune, localite, quartier,
//          drena, name, milieu, statut, regime
const LAYOUT_A_BOUNDS = [0, 100, 147, 201, 256, 310, 369, 428, 503, 561, 682, 716, 752, 100000];
const LAYOUT_B_BOUNDS = [0, 110, 168, 214, 271, 317, 362, 431, 496, 542, 668, 706, 750, 100000];
const COLUMN_NAMES = [
  'year', 'code', 'region', 'dept', 'souspref', 'commune', 'localite',
  'quartier', 'drena', 'name', 'milieu', 'statut', 'regime',
] as const;

// Layout B (fichier_13) uses vertically-centred cells everywhere, including
// the Année column. Its rows sit on a 10.76pt line grid starting at y=51.3 on
// continuation pages; page 1 has one extra header row (10.76pt).
const LAYOUT_B_PITCH = 10.76;
const LAYOUT_B_PAGE_TOP = 51.3;

// Canonical region/district names as published in these PDFs (used only to
// repair line-wrap/clipped variants such as "HAUT-" or "KABADOUG OU").
const REGION_CANONICAL = [
  'Abidjan', 'Agneby-Tiassa', 'Bafing', 'Bagoue', 'Belier', 'Bere', 'Bounkani',
  'Cavally', 'Folon', 'Gbokle', 'Gbêkê', 'Gontougo', 'Grands Ponts', 'Guemon',
  'Gôh', 'Hambol', 'Haut-Sassandra', 'Iffou', 'Indenie-Djuablin', 'Kabadougou',
  'La Me', 'Lôh-Djiboua', 'Marahoue', 'Moronou', "N'Zi", 'Nawa', 'Poro',
  'San Pedro', 'Sud-Comoe', 'Tchologo', 'Tonkpi', 'Worodougou', 'Yamoussoukro',
];

const STOP_WORDS = new Set([
  'A', 'AU', 'AUX', 'AV', 'AVENUE', 'BIA', 'BOULEVARD', 'CAMP', 'CARREFOUR',
  'CENTRE', 'CHEZ', 'CITE', 'COLLEGE', 'DANS', 'DE', 'DES', 'DU', 'ECOLE',
  'EGLISE', 'EN', 'EST', 'ET', 'EXTENSION', 'GARE', 'I', 'II', 'III', 'IV',
  'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'LA', 'LE', 'LES', 'LYCEE',
  'MAIRIE', 'MARCHE', 'MILITAIRE', 'NORD', 'NOUVEAU', 'NOUVELLE', 'OU', 'OUEST',
  'PAR', 'PARC', 'PONT', 'POUR', 'PREFECTURE', 'PRIMAIRE', 'QUARTIER',
  'RESIDENTIEL', 'ROUTE', 'RUE', 'SAINT', 'SAINTE', 'SECONDAIRE', 'SOUS',
  'SUD', 'SUR', 'UN', 'UNE', 'VERS', 'VILLE', 'ZONE', 'CI', 'CIE', 'BC', 'TP',
  'CEG', 'PMI', 'RDA', 'SOS', 'GSPM', 'GFCI',
]);

function cleanText(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function decodeHtml(value: string): string {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function stripAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

/** French title case for location names (ABIDJAN -> Abidjan, N'ZI -> N'Zi). */
function titleCase(value: string): string {
  return cleanText(value)
    .toLowerCase()
    .replace(/(^|[\s\-'’(])(\p{L})/gu, (_, prefix: string, ch: string) => prefix + ch.toUpperCase());
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchText(url: string): Promise<string> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(60_000),
        headers: { 'User-Agent': 'ZevPdfSchoolDirectoryImporter/1.0 (+https://zevpdf.com)' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
      return await res.text();
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await sleep(attempt * 1000);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Failed to fetch ${url}`);
}

async function fetchPdf(url: string): Promise<Buffer> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(120_000),
        headers: {
          accept: 'application/pdf,*/*',
          'User-Agent': 'ZevPdfSchoolDirectoryImporter/1.0 (+https://zevpdf.com)',
        },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 1000 || buf.subarray(0, 4).toString('latin1') !== '%PDF') {
        throw new Error(`Expected PDF from ${url} but received ${buf.length} bytes`);
      }
      return buf;
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await sleep(attempt * 1000);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Failed to download ${url}`);
}

async function discoverPdfs(): Promise<{ pageTitle: string; sources: PdfSource[] }> {
  const html = await fetchText(SOURCE_PAGE);
  const pageTitleRaw = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '';
  const pageTitle = cleanText(decodeHtml(pageTitleRaw.replace(/<[^>]+>/g, '')));

  const sources: PdfSource[] = [];
  const seen = new Set<string>();
  const hrefRe = /href=["']([^"']+\.pdf)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = hrefRe.exec(html))) {
    const resolved = new URL(decodeHtml(m[1]), SOURCE_PAGE).toString();
    if (seen.has(resolved)) continue;
    seen.add(resolved);
    // The media card's <h6> title follows the PDF anchor.
    const nearby = html.slice(m.index, m.index + 1500);
    const titleHtml = nearby.match(/<h6[^>]*>([\s\S]*?)<\/h6>/i)?.[1] ?? '';
    const title = cleanText(decodeHtml(titleHtml.replace(/<[^>]+>/g, '')));
    const fileName = path.basename(new URL(resolved).pathname);
    sources.push({ url: resolved, title, fileName });
  }
  sources.sort((a, b) => a.fileName.localeCompare(b.fileName, undefined, { numeric: true }));
  return { pageTitle, sources };
}

function resolveType(listTitle: string, pageTitle: string): AllowedType | null {
  const list = stripAccents(listTitle).toUpperCase();
  const page = stripAccents(pageTitle).toUpperCase();
  // Collèges publics / Lycées publics are explicitly secondary lists.
  if (/(COLLEGES?|LYCEES?)\s+PUBLICS?/.test(list)) return 'Secondary';
  // The private PDF lists "établissements privés" under the page explicitly
  // titled "Etablissements secondaires" — level is secondary, not guessed.
  if (/ETABLISSEMENTS?\s+PRIVES?/.test(list) && /ETABLISSEMENTS?\s+SECONDAIRES?/.test(page)) {
    return 'Secondary';
  }
  return null;
}

function listLabel(listTitle: string): string {
  const t = stripAccents(listTitle).toUpperCase();
  if (/COLLEGES?\s+PUBLICS?/.test(t)) return 'Collège public';
  if (/LYCEES?\s+PUBLICS?/.test(t)) return 'Lycée public';
  if (/ETABLISSEMENTS?\s+PRIVES?/.test(t)) return 'Établissement privé';
  return listTitle || 'Établissement secondaire';
}

async function ensurePdftotext(): Promise<void> {
  try {
    await execFileAsync('pdftotext', ['-v']);
  } catch (err) {
    throw new Error(
      'pdftotext (poppler-utils) is required to parse these PDFs and was not found on PATH. ' +
      'Install poppler-utils or adapt the extractor to python3 pdfplumber/PyPDF2. ' +
      `(${err instanceof Error ? err.message : String(err)})`,
    );
  }
}

async function extractTsv(pdfPath: string): Promise<string> {
  const { stdout } = await execFileAsync('pdftotext', ['-tsv', pdfPath, '-'], {
    maxBuffer: 128 * 1024 * 1024,
  });
  return stdout;
}

function parseTsvWords(tsv: string): TsvWord[] {
  const lines = tsv.split(/\r?\n/);
  const words: TsvWord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    if (!line) continue;
    const parts = line.split('\t');
    if (parts.length < 12 || parts[0] !== '5') continue;
    const page = Number(parts[1]);
    const left = Number(parts[6]);
    const top = Number(parts[7]);
    const text = decodeHtml(parts[11]);
    if (!Number.isFinite(page) || !Number.isFinite(left) || !Number.isFinite(top) || !text) continue;
    words.push({ page, left, top, text });
  }
  return words;
}

function detectLayout(words: TsvWord[]): 'A' | 'B' {
  // All three PDFs put their first Code_DSPS header on page 1.
  const header = words.find((w) => w.text === 'Code_DSPS');
  if (header) return header.left > 112 ? 'B' : 'A';
  const codeWord = words.find((w) => /^[A-Z]?\d{4,6}$/i.test(w.text) && w.left > 80 && w.left < 160);
  if (codeWord) return codeWord.left > 112 ? 'B' : 'A';
  throw new Error('Unable to detect PDF column layout (Code_DSPS column not found)');
}

function columnFor(left: number, bounds: number[]): number {
  for (let i = 0; i < bounds.length - 1; i++) {
    if (left >= bounds[i] && left < bounds[i + 1]) return i;
  }
  return bounds.length - 2;
}

function lowerBound(sorted: number[], target: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] < target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

function normalizeWordToken(value: string): string {
  return stripAccents(value).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function canonicalRegionName(value: string): string {
  const raw = cleanText(value);
  const norm = normalizeWordToken(raw).toUpperCase();
  const byNorm = new Map<string, string>();
  for (const name of REGION_CANONICAL) {
    byNorm.set(normalizeWordToken(name).toUpperCase(), name);
  }
  const exact = byNorm.get(norm);
  if (exact) return exact;
  if (norm.length >= 3 && /[-/]$/.test(raw)) {
    const prefix = norm.replace(/[-/]+$/, '');
    const matches = REGION_CANONICAL.filter((name) =>
      normalizeWordToken(name).toUpperCase().startsWith(prefix),
    );
    if (matches.length === 1) return matches[0];
  }
  return titleCase(raw) || raw;
}

function shouldJoinWrappedFragment(
  prevLast: string,
  nextFirst: string,
  column: string,
  tokenDictionary: Set<string>,
): boolean {
  if (tokenDictionary.has(normalizeWordToken(prevLast + nextFirst))) return true;
  if (column === 'name') return false;
  const nextNorm = normalizeWordToken(nextFirst);
  if (!nextNorm || /^\d+$/.test(nextNorm)) return false;
  if (STOP_WORDS.has(nextNorm)) return false;
  if ([...nextNorm].length <= 2) return true;
  return false;
}

function joinCellWords(
  items: Array<{ top: number; left: number; text: string }>,
  column: string,
  tokenDictionary: Set<string>,
): string {
  if (!items.length) return '';
  const sorted = [...items].sort((a, b) => a.top - b.top || a.left - b.left);
  const lines: Array<{ y: number; words: Array<{ left: number; text: string }> }> = [];
  for (const item of sorted) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(item.top - last.y) <= 2.5) {
      last.words.push({ left: item.left, text: item.text });
    } else {
      lines.push({ y: item.top, words: [{ left: item.left, text: item.text }] });
    }
  }
  let out = '';
  let prevLast = '';
  for (const line of lines) {
    const tokens = line.words.sort((a, b) => a.left - b.left).map((w) => w.text);
    if (!tokens.length) continue;
    const first = tokens[0];
    const joinSpecial = /[-/'’]$/.test(out);
    const joinFragment =
      Boolean(out) && shouldJoinWrappedFragment(prevLast, first, column, tokenDictionary);
    if (out && (joinSpecial || joinFragment)) {
      out += first;
      if (tokens.length > 1) {
        out += ` ${tokens.slice(1).join(' ')}`;
        prevLast = tokens[tokens.length - 1];
      } else {
        prevLast = prevLast + first;
      }
    } else {
      out += out ? ` ${tokens.join(' ')}` : tokens.join(' ');
      prevLast = tokens[tokens.length - 1];
    }
  }
  return cleanText(out);
}

function parsePdfRows(
  tsv: string,
  fileLabel: string,
  tokenDictionary: Set<string>,
): ParsedRow[] {
  const allWords = parseTsvWords(tsv);
  if (!allWords.length) throw new Error(`${fileLabel}: pdftotext returned no words`);

  const layout = detectLayout(allWords);
  const bounds = layout === 'A' ? LAYOUT_A_BOUNDS : LAYOUT_B_BOUNDS;
  const pages = new Map<number, TsvWord[]>();
  for (const w of allWords) {
    const list = pages.get(w.page) ?? [];
    list.push(w);
    pages.set(w.page, list);
  }

  const rows: ParsedRow[] = [];
  for (const page of [...pages.keys()].sort((a, b) => a - b)) {
    const rawWords = pages.get(page)!;
    // Drop the repeated/excel column header row (present on page 1).
    const headerWord = rawWords.find((w) => w.text === 'Code_DSPS');
    const hasHeader = Boolean(headerWord);
    const words = headerWord
      ? rawWords.filter((w) => Math.abs(w.top - headerWord.top) > 4)
      : rawWords;

    const codeWords = words
      .filter((w) =>
        w.left >= bounds[1] && w.left < bounds[2] && /^[A-Z]?\d{4,6}$/i.test(w.text),
      )
      .sort((a, b) => a.top - b.top);
    if (!codeWords.length) continue;

    type RecordBucket = { code: string; cols: Map<number, Array<{ top: number; left: number; text: string }>> };
    const buckets: RecordBucket[] = codeWords.map((w) => ({
      code: w.text,
      cols: new Map(),
    }));

    let assignIndex: (top: number) => number;

    if (layout === 'A') {
      // In fichiers 11/12 the repeating Année cell is bottom-aligned and marks
      // the last visual line of each record's block.
      const yearWords = words
        .filter((w) =>
          w.left >= bounds[0] && w.left < bounds[1] && /^\d{4}_\d{4}$/.test(w.text),
        )
        .sort((a, b) => a.top - b.top);
      if (yearWords.length !== codeWords.length) {
        throw new Error(
          `${fileLabel} page ${page}: expected ${codeWords.length} record anchors but found ` +
          `${yearWords.length} Année markers`,
        );
      }
      const ends = yearWords.map((w) => w.top);
      assignIndex = (top: number) => {
        const idx = lowerBound(ends, top - 2.0);
        if (idx < buckets.length) return idx;
        return top <= ends[ends.length - 1] + 3 ? buckets.length - 1 : -1;
      };
    } else {
      // In fichier 13 all cells are vertically centred. Recover each row's
      // height (in line units) from the code-centre spacing, then use the
      // contiguous row boundaries to assign words to records.
      const heights: number[] = [];
      const topBorder = LAYOUT_B_PAGE_TOP + (hasHeader ? LAYOUT_B_PITCH : 0);
      const h0 = Math.round((2 * (codeWords[0].top - topBorder)) / LAYOUT_B_PITCH);
      if (h0 < 1 || h0 > 10) {
        throw new Error(
          `${fileLabel} page ${page}: unexpected first row height ${h0} (top=${codeWords[0].top})`,
        );
      }
      heights.push(h0);
      for (let i = 0; i < codeWords.length - 1; i++) {
        const dy = codeWords[i + 1].top - codeWords[i].top;
        const sum = Math.round((2 * dy) / LAYOUT_B_PITCH);
        const nextHeight = sum - heights[i];
        if (nextHeight < 1 || nextHeight > 10) {
          throw new Error(
            `${fileLabel} page ${page}: unable to resolve row heights at record ${i + 1} ` +
            `(dy=${dy.toFixed(2)}, height=${nextHeight})`,
          );
        }
        heights.push(nextHeight);
      }
      const rowTops = codeWords.map((w, i) => w.top - (heights[i] * LAYOUT_B_PITCH) / 2);
      const rowBottoms = codeWords.map((w, i) => w.top + (heights[i] * LAYOUT_B_PITCH) / 2);
      const splits: number[] = [];
      for (let i = 0; i < codeWords.length - 1; i++) {
        splits.push((rowBottoms[i] + rowTops[i + 1]) / 2);
      }
      assignIndex = (top: number) => {
        const idx = lowerBound(splits, top);
        return idx >= buckets.length ? buckets.length - 1 : idx;
      };
    }

    for (const w of words) {
      const col = columnFor(w.left, bounds);
      if (col === 0 || col === 1) continue; // Année and Code_DSPS handled above
      const idx = assignIndex(w.top);
      if (idx < 0) continue;
      const bucket = buckets[idx];
      const list = bucket.cols.get(col) ?? [];
      list.push({ top: w.top, left: w.left, text: w.text });
      bucket.cols.set(col, list);
    }

    for (const bucket of buckets) {
      const values: Record<string, string> = {};
      for (let col = 2; col < COLUMN_NAMES.length; col++) {
        const columnName = COLUMN_NAMES[col];
        values[columnName] = joinCellWords(
          bucket.cols.get(col) ?? [],
          columnName,
          tokenDictionary,
        );
      }
      rows.push({
        code: bucket.code,
        name: values.name,
        region: values.region,
        dept: values.dept,
        souspref: values.souspref,
        commune: values.commune,
        localite: values.localite,
        quartier: values.quartier,
        drena: values.drena,
        milieu: values.milieu,
        statut: values.statut,
        regime: values.regime,
      });
    }
  }
  return rows;
}

function buildAddress(row: ParsedRow): string | null {
  const parts = [row.souspref, row.commune, row.localite, row.quartier]
    .map(titleCase)
    .filter(Boolean);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const part of parts) {
    const key = part.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(part);
  }
  return unique.length ? unique.join(', ') : null;
}

function buildTagline(row: ParsedRow, sourceLabel: string): string {
  const parts: string[] = [`Niveau: Secondaire (${sourceLabel})`];
  if (row.statut) parts.push(`Statut: ${row.statut}`);
  if (row.milieu) parts.push(`Milieu: ${row.milieu}`);
  if (row.regime) parts.push(`Régime: ${row.regime}`);
  parts.push('DESPS 2021–2022');
  return parts.join(' · ').slice(0, MAX_VARCHAR);
}

async function main(): Promise<void> {
  console.log(`Côte d'Ivoire (DESPS 2021–2022 PDFs) school import — ${APPLY ? 'APPLY' : 'DRY RUN'}`);
  await ensurePdftotext();

  const { pageTitle, sources } = await discoverPdfs();
  if (!sources.length) throw new Error(`No PDF links found on ${SOURCE_PAGE}`);
  console.log(`Source page title: "${pageTitle}"`);
  console.log(`PDF links found: ${sources.length} (${sources.map((s) => `${s.fileName}: ${s.title || 'untitled'}`).join('; ')})`);

  const tmpDir = await mkdtemp(path.join(os.tmpdir(), 'ci-schools-'));
  const seenSlugs = new Set<string>();
  const schools: SchoolCreate[] = [];
  const stats = {
    sourceRows: 0,
    skippedNoName: 0,
    skippedNoLevel: 0,
    skippedNoLocation: 0,
    duplicateSlugs: 0,
    truncatedSlugs: 0,
    bySource: {} as Record<string, number>,
    byType: {} as Record<string, number>,
    skippedNoLevelLabels: new Map<string, number>(),
    regions: new Set<string>(),
  };

  const prisma = APPLY ? new PrismaClient() : null;
  let written = 0;

  try {
    // Download/extract all three PDFs first so the token dictionary can use
    // every PDF's unabridged words when repairing mid-word line wraps.
    const preparedSources: Array<{
      source: PdfSource;
      tsv: string;
      type: AllowedType | null;
      label: string;
    }> = [];
    for (const source of sources) {
      console.log(`Fetching ${source.fileName} — ${source.title || 'untitled'} ...`);
      const buf = await fetchPdf(source.url);
      const pdfPath = path.join(tmpDir, source.fileName);
      await writeFile(pdfPath, buf);
      const tsv = await extractTsv(pdfPath);
      preparedSources.push({
        source,
        tsv,
        type: resolveType(source.title, pageTitle),
        label: listLabel(source.title),
      });
    }
    const tokenDictionary = new Set<string>();
    for (const item of preparedSources) {
      for (const w of parseTsvWords(item.tsv)) {
        const norm = normalizeWordToken(w.text);
        if (norm.length >= 4) tokenDictionary.add(norm);
      }
    }

    const parsedSources = preparedSources.map((item) => ({
      source: item.source,
      type: item.type,
      label: item.label,
      rows: parsePdfRows(item.tsv, item.source.fileName, tokenDictionary),
    }));

    // Repair source-rendered truncations of Département values when the same
    // region/PDF also contains a longer value with the same prefix (e.g.
    // NIAKARAMADOU -> NIAKARAMADOUGOU, FERKESSEDOUGO -> FERKESSEDOUGOU).
    // Distinct departments sharing a prefix (MAN/MANKONO, KANI/KANIASSO)
    // belong to different regions and are left untouched.
    type DeptInfo = { regions: Set<string>; displays: Map<string, number> };
    const deptInfo = new Map<string, DeptInfo>();
    for (const item of parsedSources) {
      for (const row of item.rows) {
        const dept = cleanText(row.dept);
        if (!dept) continue;
        const norm = normalizeWordToken(dept);
        if (!norm) continue;
        const regionKey = canonicalRegionName(row.region);
        let info = deptInfo.get(norm);
        if (!info) {
          info = { regions: new Set(), displays: new Map() };
          deptInfo.set(norm, info);
        }
        info.regions.add(regionKey);
        info.displays.set(dept, (info.displays.get(dept) ?? 0) + 1);
      }
    }
    const bestDisplay = (info: DeptInfo): string => {
      let best = '';
      let bestCount = -1;
      for (const [value, count] of info.displays) {
        if (count > bestCount || (count === bestCount && value.length > best.length)) {
          best = value;
          bestCount = count;
        }
      }
      return best;
    };
    const deptKeys = [...deptInfo.keys()];
    const deptReplacement = new Map<string, string>();
    for (const key of deptKeys) {
      const info = deptInfo.get(key)!;
      if (info.regions.size !== 1) continue;
      const [region] = [...info.regions];
      const candidates = deptKeys.filter((other) => {
        if (other === key || !other.startsWith(key)) return false;
        const otherInfo = deptInfo.get(other)!;
        return otherInfo.regions.size === 1 && otherInfo.regions.has(region);
      });
      if (candidates.length === 1) {
        deptReplacement.set(key, bestDisplay(deptInfo.get(candidates[0])!));
      }
    }

    for (const { source, type, label, rows } of parsedSources) {
      stats.sourceRows += rows.length;

      const toWriteForSource: SchoolCreate[] = [];
      let added = 0;
      let skippedDup = 0;

      for (const row of rows) {
        const name = cleanText(row.name);
        if (!name) {
          stats.skippedNoName++;
          continue;
        }
        if (!type) {
          stats.skippedNoLevel++;
          const rawLabel = buildTagline(row, label || source.title || source.fileName);
          stats.skippedNoLevelLabels.set(rawLabel, (stats.skippedNoLevelLabels.get(rawLabel) ?? 0) + 1);
          continue;
        }
        const region = cleanText(row.region);
        if (!region) {
          stats.skippedNoLocation++;
          continue;
        }

        const baseSlug = slugify(name);
        if (!baseSlug) {
          stats.skippedNoName++;
          continue;
        }
        const maxBase = MAX_VARCHAR - SLUG_SUFFIX.length;
        if (baseSlug.length > maxBase) stats.truncatedSlugs++;
        const slug = `${baseSlug.slice(0, maxBase)}${SLUG_SUFFIX}`;
        if (seenSlugs.has(slug)) {
          stats.duplicateSlugs++;
          skippedDup++;
          continue;
        }
        seenSlugs.add(slug);

        const regionTitle = canonicalRegionName(region) || region;
        const districtRaw = cleanText(row.dept);
        const districtNorm = normalizeWordToken(districtRaw);
        let districtResolved = '';
        if (districtRaw) {
          districtResolved =
            deptReplacement.get(districtNorm) ??
            (deptInfo.has(districtNorm) ? bestDisplay(deptInfo.get(districtNorm)!) : districtRaw);
        }
        const district = districtResolved ? titleCase(districtResolved) : null;

        const candidate: SchoolCreate = {
          slug,
          name,
          type,
          country: COUNTRY,
          region: regionTitle,
          district,
          address: buildAddress(row),
          tagline: buildTagline(row, label),
          sourceUrl: source.url,
          published: true,
          verified: false,
        };
        schools.push(candidate);
        toWriteForSource.push(candidate);
        added++;
        stats.byType[type] = (stats.byType[type] ?? 0) + 1;
        stats.regions.add(regionTitle);
      }

      stats.bySource[source.fileName] = added;
      console.log(
        `  rows=${rows.length} prepared=${added} dupSlug=${skippedDup}` +
        (type ? ` type=${type}` : ' skippedNoLevel=all'),
      );

      if (APPLY && prisma) {
        for (let i = 0; i < toWriteForSource.length; i += BATCH_SIZE) {
          const batch = toWriteForSource.slice(i, i + BATCH_SIZE);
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
      }
    }
  } finally {
    if (prisma) await prisma.$disconnect();
    await rm(tmpDir, { recursive: true, force: true });
  }

  console.log('\nSummary:');
  console.log(`  source rows parsed: ${stats.sourceRows}`);
  console.log(`  unique schools prepared: ${schools.length}`);
  console.log(`  by source: ${JSON.stringify(stats.bySource)}`);
  console.log(`  by type: ${JSON.stringify(stats.byType)}`);
  console.log(`  regions represented: ${stats.regions.size}`);
  console.log(`  skipped blank name/slug: ${stats.skippedNoName}`);
  console.log(`  skipped no explicit matching level: ${stats.skippedNoLevel}`);
  console.log(`  skipped missing region: ${stats.skippedNoLocation}`);
  console.log(`  skipped duplicate slug: ${stats.duplicateSlugs}`);
  console.log(`  slugs truncated to ${MAX_VARCHAR} chars: ${stats.truncatedSlugs}`);
  if (stats.skippedNoLevelLabels.size) {
    console.log('  skipped rows raw status/level (tagline diagnostics, not written):');
    for (const [label, count] of [...stats.skippedNoLevelLabels.entries()].sort((a, b) => b[1] - a[1])) {
      console.log(`    ${count}  ${label}`);
    }
  }
  if (schools.length) {
    console.log('  sample:', JSON.stringify(schools[0], null, 2));
  }
  if (APPLY) {
    console.log(`  Applied: ${written} Côte d'Ivoire school rows upserted (update:{} keeps re-runs idempotent).`);
  } else {
    console.log('\nDry run complete — nothing written. Re-run with --apply to write to the database.');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
