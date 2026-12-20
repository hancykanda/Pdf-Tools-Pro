/**
 * Deep-import ALL details from a school.co.tz profile: Basic Info, Academics
 * (subjects, combinations, teacher/student counts, ratio), NECTA results,
 * Facilities (images + library/food/transport/other), Fees, Gallery.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/import-school-deep.ts --limit=20          # dry run
 *   npx tsx scripts/import-school-deep.ts --apply --limit=20  # first 20
 *   npx tsx scripts/import-school-deep.ts --apply             # all
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';

const exec = promisify(execFile);
const APPLY = process.argv.includes('--apply');
const LIMIT = Number(process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1] || 0);
// `--new` targets only the recently added profiles that have no deep data yet
// (the original importer always writes a `facilities` JSON string).
const NEW_ONLY = process.argv.includes('--new');
const CONCURRENCY = Math.max(1, Math.min(4, Number(process.argv.find((a) => a.startsWith('--concurrency='))?.split('=')[1] || 3)));
const BASE = 'https://www.school.co.tz';

function decode(s: string): string {
  return s.replace(/&amp;/g, '&').replace(/&#039;|&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ').replace(/&#8211;/g, '-').replace(/<[^>]+>/g, '').trim();
}

async function get(url: string): Promise<string> {
  try {
    const { stdout } = await exec('curl', ['-sL', '--max-time', '35', url], { maxBuffer: 12 * 1024 * 1024 });
    return stdout;
  } catch { return ''; }
}

function idFromSource(sourceUrl: string): string | null {
  const m = sourceUrl.match(/school\.co\.tz\/([^/]+)\/school-profile/i);
  return m ? m[1] : null;
}

function cleanBlock(html: string, heading: RegExp, next: RegExp): string {
  const start = html.search(heading);
  if (start < 0) return '';
  const rest = html.slice(start);
  const end = rest.search(next);
  return decode(end > 0 ? rest.slice(0, end) : rest.slice(0, 2500));
}

function imagesIn(html: string, keyword?: RegExp): string[] {
  let src = html;
  if (keyword) {
    const i = src.search(keyword);
    if (i < 0) return [];
    src = src.slice(i, i + 6000);
  }
  // Source stores gallery/facility photos under /gallery/images/<id>/… and
  // /uploads/… — both must be captured (earlier runs only matched /uploads/).
  return Array.from(src.matchAll(/(?:src|href|data-src|data-original)=["'](\/(?:uploads|gallery\/images|gallery\/thumbs)\/[^"']+\.(?:jpg|jpeg|png|webp|gif))["']/gi))
    .map((m) => `${BASE}${m[1]}`)
    .filter((v, i, a) => a.indexOf(v) === i && !/school_logo|\/thumbs\//i.test(v))
    .slice(0, 60);
}

async function deepOne(sourceUrl: string) {
  const id = idFromSource(sourceUrl);
  if (!id) return null;

  const [basic, academics, s7, s4, classrooms, dorms, sports, others, feePrimary, feeNursery, gallery] = await Promise.all([
    get(sourceUrl),
    get(`${BASE}/${id}/academics`),
    get(`${BASE}/${id}/standard-seven-results`),
    get(`${BASE}/${id}/standard-four-results`),
    get(`${BASE}/${id}/classrooms-details`),
    get(`${BASE}/${id}/dormitories-details`),
    get(`${BASE}/${id}/sports-details`),
    get(`${BASE}/${id}/other-details`),
    get(`${BASE}/${id}/primary-level-fee`),
    get(`${BASE}/${id}/nursery-level-fee`),
    get(`${BASE}/school-gallery/${id}`),
  ]);

  // Tagline: often shown next to the school name on profile.
  const tagline = decode(basic.match(/<div class="profile_smoto">\s*<div>([^<]+)<\/div>/i)?.[1] || '').slice(0, 180) || null;

  // Academics subjects and combinations.
  const acText = decode(academics);
  const subjStart = acText.indexOf('Ordinary Level Subjects');
  const subjEnd = acText.indexOf('Advanced Level Combinations');
  const combEnd = acText.indexOf('Number of Teachers');
  const subjects = subjStart >= 0 && subjEnd > subjStart
    ? acText.slice(subjStart + 24, subjEnd).split('\n').map((s) => s.trim()).filter((s) => s.length > 1 && s.length < 80)
    : [];
  const combinations = subjEnd >= 0 && combEnd > subjEnd
    ? acText.slice(subjEnd + 28, combEnd).split('\n').map((s) => s.trim()).filter((s) => /^[A-Z]{2,5}$/.test(s))
    : [];
  const teachersCount = Number(acText.match(/Number of Teachers:\s*(\d+)/i)?.[1]) || null;
  const studentsCount = Number(acText.match(/Number of Students:\s*(\d+)/i)?.[1]) || null;
  const studentRatio = acText.match(/Student-Teacher ratio:\s*([0-9:]+)/i)?.[1] || null;

  // NECTA results: store raw text only when real data exists.
  // NECTA results are stored as a JS array: var nectaData = [...]
  const nectaFrom = (html: string) => {
    const m = html.match(/var\s+nectaData\s*=\s*(\[[\s\S]*?\]);/i);
    if (!m) return null;
    try {
      const arr = JSON.parse(m[1]);
      return Array.isArray(arr) && arr.length ? JSON.stringify(arr).slice(0, 6000) : null;
    } catch { return null; }
  };
  const necta7 = nectaFrom(s7);
  const necta4 = nectaFrom(s4);

  // Facilities images and flags.
  const facilityImages = {
    classrooms: imagesIn(classrooms),
    dormitories: imagesIn(dorms),
    sports: imagesIn(sports),
  };
  const otherText = decode(otherDetailsText(others));
  const has = (label: string) => new RegExp(`^${label}\\s*$`, 'mi').test(otherText);
  const facilities = JSON.stringify({
    ...facilityImages,
    library: has('Library'),
    food: has('Food'),
    transport: has('Transport'),
    otherActivities: has('Other Activities'),
    necta7: necta7 || null,
    necta4: necta4 || null,
  });

  const fee = (html: string, label: string) => {
    const text = decode(html);
    const m = text.match(new RegExp(`${label}\\s*FEE[\\s\\S]{0,500}?FEE\\s*:\\s*([^\\n]+)`, 'i'));
    const v = m ? m[1].trim() : '';
    const meaningful = v.replace(/[^0-9A-Za-z]/g, '');
    return /\d/.test(meaningful) ? v.slice(0, 80) : null;
  };

  const galleryImages = imagesIn(gallery)
    .filter((u) => !/school_logo/i.test(u))
    .slice(0, 40);

  return {
    tagline,
    subjects: subjects.length ? JSON.stringify(subjects) : null,
    combinations: combinations.length ? JSON.stringify(combinations) : null,
    teachersCount,
    studentsCount,
    studentRatio,
    facilities,
    feePrimary: fee(feePrimary, 'PRIMARY'),
    feeNursery: fee(feeNursery, 'NURSERY'),
    gallery: galleryImages.length ? JSON.stringify(galleryImages) : null,
  };
}

function otherDetailsText(html: string): string {
  const i = html.search(/Library/i);
  return i >= 0 ? html.slice(i, i + 3000) : '';
}

async function main() {
  let schools = await prisma.school.findMany({
    where: {
      published: true,
      sourceUrl: { not: null },
      ...(NEW_ONLY ? { facilities: null } : {}),
    },
    select: { id: true, name: true, sourceUrl: true },
    orderBy: { name: 'asc' },
  });
  if (LIMIT) schools = schools.slice(0, LIMIT);
  console.log(`Deep-import ${schools.length} schools (${APPLY ? 'APPLY' : 'dry run'}, concurrency ${CONCURRENCY})`);

  let done = 0, failed = 0;
  for (let i = 0; i < schools.length; i += CONCURRENCY) {
    const batch = schools.slice(i, i + CONCURRENCY);
    const results = await Promise.all(batch.map((s) => deepOne(s.sourceUrl!)));
    for (let j = 0; j < batch.length; j++) {
      const s = batch[j];
      const d = results[j];
      if (!d) { console.log(`  [no id] ${s.name}`); failed++; continue; }
      const jlen = (v: string | null) => v ? JSON.parse(v).length : 0;
      console.log(`  ${s.name} | subjects:${jlen(d.subjects)} combos:${jlen(d.combinations)} teachers:${d.teachersCount} students:${d.studentsCount} ratio:${d.studentRatio} gallery:${jlen(d.gallery)} fees:${d.feePrimary || '-'}/${d.feeNursery || '-'}`);
      if (APPLY) {
        await prisma.school.update({ where: { id: s.id }, data: d });
        done++;
      }
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  console.log(APPLY ? `Deep-imported ${done}, failed ${failed}` : `Dry run — ${schools.length} ready`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
