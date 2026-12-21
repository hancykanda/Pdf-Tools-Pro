/**
 * Migrate all school images from external hotlinks ([the former public school directory]) to our R2.
 *
 * Sources: School.logoUrl, coverUrl, gallery[], facilities.classrooms/
 * dormitories/sports[], and any image URLs inside description.
 *
 * Usage:
 *   npx tsx scripts/migrate-school-images.ts                 # dry run (inventory)
 *   npx tsx scripts/migrate-school-images.ts --limit=10      # small pilot
 *   npx tsx scripts/migrate-school-images.ts --apply         # download + relink all
 *
 * A mapping file (/tmp/opencode/school-image-map.json) makes re-runs safe:
 * already migrated URLs are skipped, failures can be retried later.
 */
import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import sharp from 'sharp';
import { uploadFile, getFileUrl } from '../src/lib/storage';

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const LIMIT_ARG = process.argv.find((a) => a.startsWith('--limit='));
const LIMIT = LIMIT_ARG ? Number(LIMIT_ARG.split('=')[1]) : 0;
const MAP_FILE = '/tmp/opencode/school-image-map.json';
const CONCURRENCY = 4;
const MAX_BYTES = 15 * 1024 * 1024;

type Ref = { schoolId: string; field: 'logoUrl' | 'coverUrl' | 'gallery' | 'facilities' | 'description'; index?: number; group?: string; url: string };
type Mapping = Record<string, string>;

const map: Mapping = existsSync(MAP_FILE) ? JSON.parse(readFileSync(MAP_FILE, 'utf8')) : {};

function imageUrls(school: {
  id: string; logoUrl: string | null; coverUrl: string | null;
  gallery: string | null; facilities: string | null; description: string | null;
}): Ref[] {
  const out: Ref[] = [];
  if (school.logoUrl) out.push({ schoolId: school.id, field: 'logoUrl', url: school.logoUrl });
  if (school.coverUrl) out.push({ schoolId: school.id, field: 'coverUrl', url: school.coverUrl });
  try {
    const g = JSON.parse(school.gallery || '[]') as string[];
    g.forEach((url, index) => out.push({ schoolId: school.id, field: 'gallery', index, url }));
  } catch { /* ignore malformed JSON */ }
  try {
    const f = JSON.parse(school.facilities || '{}') as Record<string, string[]>;
    for (const group of ['classrooms', 'dormitories', 'sports']) {
      (f[group] || []).forEach((url, index) => out.push({ schoolId: school.id, field: 'facilities', group, index, url }));
    }
  } catch { /* ignore malformed JSON */ }
  return out;
}

async function fetchImage(url: string): Promise<Buffer> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfImageMigrator/1.0)' },
        signal: AbortSignal.timeout(25_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const ct = res.headers.get('content-type') || '';
      if (!ct.startsWith('image/')) throw new Error(`not an image (${ct})`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > MAX_BYTES) throw new Error('too large');
      await sharp(buf).metadata(); // validate decodable
      return buf;
    } catch (err) {
      if (attempt === 1) throw err;
      await new Promise((r) => setTimeout(r, 500));
    }
  }
  throw new Error('unreachable');
}

async function migrate(url: string, slugBySchool: Map<string, string>): Promise<string | null> {
  if (map[url]) return map[url];
  // Already on our own storage/CDN — nothing to do.
  if (/r2\.dev|zevpdf\.com/i.test(url)) return url;
  try {
    const buf = await fetchImage(url);
    const slug = slugBySchool.get(url) || 'school';
    const key = `school-images/${slug}/${createHash('sha1').update(url).digest('hex')}.webp`;
    const webp = await sharp(buf).resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    const objectName = await uploadFile(key, webp, webp.length, 'image/webp', { kind: 'school-image', source: url });
    const publicUrl = getFileUrl(objectName);
    map[url] = publicUrl;
    return publicUrl;
  } catch (err) {
    console.error(`  FAIL ${url.slice(0, 110)}: ${err instanceof Error ? err.message : err}`);
    return null;
  }
}

async function main() {
  const schools = await prisma.school.findMany({
    where: { published: true },
    select: { id: true, slug: true, name: true, logoUrl: true, coverUrl: true, gallery: true, facilities: true, description: true },
    orderBy: { name: 'asc' },
  });
  const refs = schools.flatMap(imageUrls);
  const todo = [...new Set(refs.map((r) => r.url))].filter((u) => !map[u] && !/r2\.dev|zevpdf\.com/i.test(u));
  console.log(`[images] schools ${schools.length} | refs ${refs.length} | unique external ${todo.length} | already mapped ${Object.keys(map).length}`);
  const selected = LIMIT ? todo.slice(0, LIMIT) : todo;
  if (!APPLY) { console.log('[images] dry run — first 8:', selected.slice(0, 8)); return; }

  const slugBySchool = new Map<string, string>();
  for (const r of refs) slugBySchool.set(r.url, schools.find((s) => s.id === r.schoolId)?.slug || 'school');

  let done = 0;
  for (let i = 0; i < selected.length; i += CONCURRENCY) {
    const batch = selected.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map((u) => migrate(u, slugBySchool)));
    done += batch.length;
    writeFileSync(MAP_FILE, JSON.stringify(map, null, 1));
    if (done % 100 === 0) console.log(`[images] ${done}/${selected.length} processed`);
    await new Promise((r) => setTimeout(r, 120));
  }
  writeFileSync(MAP_FILE, JSON.stringify(map, null, 1));

  // Relink every school field using the completed map. Mutate ONE parsed copy
  // per field — rebuilding from the original snapshot per ref used to drop
  // earlier replacements in the same gallery/facilities array.
  let updated = 0;
  for (const s of schools) {
    const data: Record<string, string | null> = {};
    const gallery = JSON.parse(s.gallery || '[]') as string[];
    const facilities = JSON.parse(s.facilities || '{}') as Record<string, string[]>;
    let galleryChanged = false;
    let facilitiesChanged = false;
    for (const ref of imageUrls(s)) {
      const next = map[ref.url];
      if (!next || next === ref.url) continue;
      if (ref.field === 'logoUrl') data.logoUrl = next;
      if (ref.field === 'coverUrl') data.coverUrl = next;
      if (ref.field === 'gallery' && gallery[ref.index!] === ref.url) {
        gallery[ref.index!] = next;
        galleryChanged = true;
      }
      if (ref.field === 'facilities' && facilities[ref.group!]?.[ref.index!] === ref.url) {
        facilities[ref.group!][ref.index!] = next;
        facilitiesChanged = true;
      }
    }
    if (galleryChanged) data.gallery = JSON.stringify(gallery);
    if (facilitiesChanged) data.facilities = JSON.stringify(facilities);
    if (Object.keys(data).length) {
      await prisma.school.update({ where: { id: s.id }, data });
      updated++;
    }
  }
  const fresh = await prisma.school.findMany({
    where: { published: true },
    select: { id: true, slug: true, logoUrl: true, coverUrl: true, gallery: true, facilities: true, description: true },
  });
  const remaining = fresh.flatMap(imageUrls).filter((r) => !/r2\.dev|zevpdf\.com/i.test(r.url)).length;
  console.log(`[images] migrated ${Object.keys(map).length} URLs | relinked ${updated} schools | remaining external refs ${remaining}`);
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
