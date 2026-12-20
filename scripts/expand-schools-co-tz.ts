/**
 * Expand the schools directory with school.co.tz listings we do not have yet.
 *
 * Source of truth: https://www.school.co.tz (public directory; robots.txt
 * allows crawling). Only facts published there are stored: name, type derived
 * from the name/features, region, district, phone, email, description, logo
 * and features. Nothing is invented; no ratings are created.
 *
 * Usage:
 *   npx tsx scripts/expand-schools-co-tz.ts                 # dry run
 *   npx tsx scripts/expand-schools-co-tz.ts --limit=20      # small dry run
 *   npx tsx scripts/expand-schools-co-tz.ts --apply         # write new schools
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';
import { slugify } from '../src/lib/slug';

const exec = promisify(execFile);
const APPLY = process.argv.includes('--apply');
const LIMIT_ARG = process.argv.find((a) => a.startsWith('--limit='));
const LIMIT = LIMIT_ARG ? Number(LIMIT_ARG.split('=')[1]) : 0;
const BASE = 'https://www.school.co.tz';

const REGIONS = [
  'Arusha', 'Dar es Salaam', 'Dodoma', 'Geita', 'Iringa', 'Kagera', 'Katavi',
  'Kigoma', 'Kilimanjaro', 'Lindi', 'Manyara', 'Mara', 'Mbeya', 'Morogoro',
  'Mtwara', 'Mwanza', 'Njombe', 'Pemba Kaskazini', 'Pemba Kusini', 'Pwani',
  'Rukwa', 'Ruvuma', 'Shinyanga', 'Simiyu', 'Singida', 'Songwe', 'Tabora',
  'Tanga', 'Unguja Kaskazini', 'Unguja Kusini', 'Unguja Mjini Magharibi',
];

function decode(s: string): string {
  return s
    .replace(/&amp;/g, '&').replace(/&#039;|&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ').replace(/&#8211;|&#8212;/g, '-')
    .replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function canonicalRegion(raw: string): string {
  let r = decode(raw).toLowerCase().trim();
  // Source sometimes prefixes Zanzibar regions with "Zanzibar - ".
  r = r.replace(/^zanzibar\s*-\s*/, '');
  r = r.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return REGIONS.find((x) => x.toLowerCase() === r) || '';
}

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function sourceId(url: string): string {
  return (url.match(/school\.co\.tz\/([^/]+)\/school-profile/i)?.[1] || '').toLowerCase();
}

async function get(url: string): Promise<string> {
  try {
    const { stdout } = await exec('curl', ['-sL', '--max-time', '35', url], { maxBuffer: 12 * 1024 * 1024 });
    return stdout;
  } catch {
    return '';
  }
}

/** Same listing parser the original importer used, plus a generic fallback. */
function parseListings(html: string): { name: string; district: string; profile: string; region: string }[] {
  const out: { name: string; district: string; profile: string; region: string }[] = [];
  const blocks = [...html.matchAll(/<div class="search_output">([\s\S]{0,700}?)<\/div>\s*<\/div>/gi)];
  const regionRe = new RegExp(`(${REGIONS.map((r) => r.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'i');
  for (const b of blocks) {
    const block = b[1];
    const a = block.match(/<a[^>]+href="(https?:\/\/www\.school\.co\.tz\/[^"]+\/school-profile)"[^>]*>([^<]+)<\/a>/i)
      || block.match(/href="(\/[^"]+\/school-profile)"[^>]*>([^<]+)<\/a>/i);
    if (!a) continue;
    const name = decode(a[2]);
    if (name.length < 3) continue;
    const profile = a[1].startsWith('http') ? a[1] : `${BASE}${a[1]}`;
    const loc = decode(block);
    const rm = loc.match(regionRe);
    let region = rm ? rm[1] : '';
    if (/^dar/i.test(region) && /es salaam/i.test(loc)) region = 'Dar es Salaam';
    const dm = loc.match(new RegExp(`${region.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*,\\s*([^,]{2,60})`, 'i'));
    out.push({ name, profile, region, district: dm ? dm[1].trim() : '' });
  }
  return out;
}

function parseProfile(html: string) {
  const name = decode(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)?.[1] || '');
  const title = decode(html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] || '');
  const titleRegion = title.match(/\s-\s([^,]+),\s*Tanzania/i)?.[1]?.trim() || '';
  const phone = (html.match(/href="tel:([^"]+)"/i)?.[1] || '').replace(/\s/g, '');
  const email = (html.match(/href="mailto:([^"]+)"/i)?.[1] || '').trim();
  const logo = (html.match(/(?:src|href)="(\/uploads\/[^"]*school_logo[^"]*)"/i)?.[1] || '');
  const descBlock = html.match(/School Info[\s\S]{0,2200}?<\/p>/i)?.[0] || '';
  const description = decode(descBlock.replace(/^School Info\s*/i, '')).slice(0, 1800);
  const featBlock = html.match(/<div class="listed_features">([\s\S]*?)<\/div>\s*<\/div>/i)?.[1]
    || html.match(/Features([\s\S]{0,2400}?)Location/i)?.[1] || '';
  const features: string[] = [];
  for (const m of featBlock.matchAll(/<div><span>([^<]+)<\/span><i class="icon-checkmark"><\/i><\/div>/gi)) {
    const f = decode(m[1]);
    if (f && !features.includes(f)) features.push(f);
  }
  const curriculum = [
    features.includes('O-Level') ? 'NECTA O-Level' : '',
    features.includes('A-Level') ? 'NECTA A-Level' : '',
    features.includes('Primary') ? 'NECTA Primary' : '',
    features.includes('Nursery') ? 'Pre-primary' : '',
  ].filter(Boolean).join(', ') || null;
  return { name, titleRegion, phone, email, logo: logo ? `${BASE}${logo}` : null, description, features, curriculum };
}

function schoolType(name: string, features: string[]): string {
  const n = `${name} ${features.join(' ')}`.toLowerCase();
  const f = features.map((x) => x.toLowerCase());
  // Feature flags on the source profile are authoritative; the name is only
  // a fallback (e.g. "Active Tot's Zone" is a nursery, not a secondary).
  if (/university|college|institute/.test(n)) return 'University';
  if (/vocational|tvet|technical/.test(n)) return 'Vocational';
  if (f.some((x) => /nursery|pre-primary|pre primary|primary/.test(x)) && !f.some((x) => /o-level|a-level|o level|a level/.test(x))) return 'Nursery & Primary';
  if (f.some((x) => /o-level|a-level|o level|a level|secondary/.test(x))) return 'Secondary';
  if (/nursery|pre\s*and\s*primary|pre\s*primary|daycare|kids|tot/.test(name.toLowerCase())) return 'Nursery & Primary';
  if (/primary|standard/.test(name.toLowerCase())) return 'Nursery & Primary';
  if (/international/.test(n)) return 'International';
  if (/high|secondary|o.level|o-level|a.level|a-level/.test(n)) return 'Secondary';
  return 'Secondary';
}

async function main() {
  console.log(`[expand] ${APPLY ? 'APPLY' : 'dry run'}${LIMIT ? ` (limit ${LIMIT})` : ''}`);

  // 1. Listing URLs from the source sitemap.
  const sitemap = await get(`${BASE}/sitemap.xml`);
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const listingUrls = urls.filter((u) =>
    !u.includes('/school-profile') &&
    (u.includes('schools-in-') || /page=\d+/.test(u) || /O-level|A-level|Nursery|primary-schools|boarding/i.test(u)),
  );

  // 2. Crawl every listing URL (stop a base's page walk once it goes empty).
  const candidates = new Map<string, { name: string; district: string; profile: string; region: string }>();
  const maxPage = new Map<string, number>();
  for (const u of listingUrls) {
    const basePath = u.split('?')[0];
    const p = Number(u.match(/page=(\d+)/)?.[1] || 1);
    maxPage.set(basePath, Math.max(maxPage.get(basePath) || 1, p));
  }
  const toFetch: string[] = [];
  for (const [basePath, max] of maxPage) {
    toFetch.push(basePath);
    for (let p = 2; p <= Math.min(max + 1, 20); p++) toFetch.push(`${basePath}?page=${p}`);
  }
  console.log(`[expand] crawling ${toFetch.length} listing pages`);
  for (let i = 0; i < toFetch.length; i += 4) {
    const batch = toFetch.slice(i, i + 4);
    const pages = await Promise.all(batch.map((u) => get(u)));
    for (const html of pages) {
      for (const l of parseListings(html)) {
        const key = normalizeName(l.name);
        if (key && !candidates.has(key)) candidates.set(key, l);
      }
    }
  }
  console.log(`[expand] ${candidates.size} unique listing names found`);

  // 3. Compare with what we already have (by normalised name and source id).
  const existing = await prisma.school.findMany({ select: { name: true, sourceUrl: true } });
  const knownNames = new Set(existing.map((s) => normalizeName(s.name)));
  const knownIds = new Set(existing.map((s) => sourceId(s.sourceUrl || '')).filter(Boolean));
  const missing = [...candidates.values()].filter(
    (l) => !knownNames.has(normalizeName(l.name)) && !knownIds.has(sourceId(l.profile)),
  );
  console.log(`[expand] ${missing.length} are not in our DB`);

  // 4. Fetch each missing profile and store only real published facts.
  let created = 0, skipped = 0;
  let debugShown = 0;
  const skipReasons: Record<string, number> = {};
  const skip = (reason: string) => { skipReasons[reason] = (skipReasons[reason] || 0) + 1; skipped++; };
  const todo = LIMIT ? missing.slice(0, LIMIT) : missing;
  for (let i = 0; i < todo.length; i += 3) {
    const batch = todo.slice(i, i + 3);
    const htmls = await Promise.all(batch.map((l) => get(l.profile)));
    for (let j = 0; j < batch.length; j++) {
      const l = batch[j];
      const p = parseProfile(htmls[j]);
      const name = p.name || l.name;
      const key = normalizeName(name);
      const region = canonicalRegion(p.titleRegion || l.region) || canonicalRegion(l.region);
      if (!p.name) { skip('no h1 on profile'); continue; }
      if (!region) {
        if (debugShown++ < 8) console.log(`  skip region: "${p.titleRegion || l.region}" | ${name} | ${l.profile}`);
        skip('unknown region'); continue;
      }
      if (knownNames.has(key)) {
        if (debugShown++ < 8) console.log(`  skip duplicate name: ${name}`);
        skip('duplicate profile name'); continue;
      }
      knownNames.add(key);
      const type = schoolType(name, p.features);
      const slug = slugify(name);
      const data = {
        name, slug, type, region, district: l.district || null,
        phone: p.phone || null, email: p.email || null,
        description: p.description || null, curriculum: p.curriculum,
        features: p.features.length ? JSON.stringify(p.features) : null,
        logoUrl: p.logo, sourceUrl: l.profile, published: true,
      };
      console.log(`  ${name} | ${type} | ${region}${l.district ? ', ' + l.district : ''} | ${sourceId(l.profile)}`);
      if (APPLY) {
        await prisma.school.upsert({ where: { slug }, create: data, update: {} });
        created++;
      }
    }
    await new Promise((r) => setTimeout(r, 120));
  }
  console.log(APPLY ? `[expand] created ${created}, skipped ${skipped}` : `[expand] dry run: ${todo.length} candidates, skipped ${skipped}`);
  console.log('[expand] skip reasons:', JSON.stringify(skipReasons));
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
