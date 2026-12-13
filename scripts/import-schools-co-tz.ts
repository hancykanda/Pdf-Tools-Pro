/**
 * Import real school listings from school.co.tz into the ZevPdf Schools
 * directory. Only publicly listed data is collected: name, region, district,
 * type (derived from the school name), profile link, phone, email, website,
 * description, logo and features.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/import-schools-co-tz.ts            # dry run
 *   npx tsx scripts/import-schools-co-tz.ts --apply    # write to DB
 *   npx tsx scripts/import-schools-co-tz.ts --apply --regions=Arusha,Dodoma
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';
import { slugify } from '../src/lib/slug';

const exec = promisify(execFile);
const APPLY = process.argv.includes('--apply');
const regionArg = process.argv.find((a) => a.startsWith('--regions='))?.split('=')[1];
const BASE = 'https://www.school.co.tz';

/** The 31 regions listed on school.co.tz (Tanzania only). */
const REGIONS = [
  'Arusha', 'Dar-es-Salaam', 'Dodoma', 'Geita', 'Iringa', 'Kagera', 'Katavi',
  'Kigoma', 'Kilimanjaro', 'Lindi', 'Manyara', 'Mara', 'Mbeya', 'Morogoro',
  'Mtwara', 'Mwanza', 'Njombe', 'Pemba-Kaskazini', 'Pemba-Kusini', 'Pwani',
  'Rukwa', 'Ruvuma', 'Shinyanga', 'Simiyu', 'Singida', 'Songwe', 'Tabora',
  'Tanga', 'Unguja-Kaskazini', 'Unguja-Kusini', 'Unguja-Mjini-Magharibi',
];

async function get(url: string): Promise<string> {
  try {
    const { stdout } = await exec('curl', ['-sL', '--max-time', '40', url], { maxBuffer: 12 * 1024 * 1024 });
    return stdout;
  } catch {
    return '';
  }
}

function decode(s: string): string {
  return s.replace(/&amp;/g, '&').replace(/&#039;|&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ').replace(/&#8211;/g, '-').replace(/<[^>]+>/g, '').trim();
}

function schoolType(name: string): string {
  const n = name.toLowerCase();
  if (/nursery|pre\s*and\s*primary|pre\s*primary|daycare/.test(n)) return 'Nursery & Primary';
  if (/primary|standard/.test(n)) return 'Nursery & Primary';
  if (/high|secondary|o.level|o-level|a.level|a-level/.test(n)) return 'Secondary';
  if (/university|college|institute/.test(n)) return 'University';
  if (/vocational|tvet|technical/.test(n)) return 'Vocational';
  if (/boarding/i.test(n)) return 'Boarding';
  return 'Secondary';
}

type Listing = { name: string; district: string; profile: string; region: string };

function parseListings(html: string, region: string): Listing[] {
  const out: Listing[] = [];
  // Each result: <a href=".../school-profile">NAME</a> then "Private" and "Region, District"
  const re = /<div class="search_output">\s*<div><a[^>]+href="(https?:\/\/www\.school\.co\.tz\/[^"]+\/school-profile)"[^>]*>([^<]+)<\/a><\/div>([\s\S]{0,420}?)<\/div>\s*<\/div>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const name = decode(m[2]);
    const block = decode(m[3]);
    const loc = block.match(/(?:Private|Government|Public)?\s*(Arusha|Dar es Salaam|Dar-es-Salaam|Dodoma|Geita|Iringa|Kagera|Katavi|Kigoma|Kilimanjaro|Lindi|Manyara|Mara|Mbeya|Morogoro|Mtwara|Mwanza|Njombe|Pemba Kaskazini|Pemba Kusini|Pwani|Rukwa|Ruvuma|Shinyanga|Simiyu|Singida|Songwe|Tabora|Tanga|Unguja Kaskazini|Unguja Kusini|Unguja Mjini Magharibi)\s*,\s*([^,]+)/i);
    if (!name || name.length < 3) continue;
    out.push({
      name,
      district: loc ? loc[2].trim() : '',
      profile: m[1],
      region: loc ? loc[1].replace('Dar-es-Salaam', 'Dar es Salaam') : region.replace(/-/g, ' '),
    });
  }
  return out;
}

function parseProfile(html: string) {
  const phone = (html.match(/href="tel:([^"]+)"/i)?.[1] || '').replace(/\s/g, '');
  const email = (html.match(/href="mailto:([^"]+)"/i)?.[1] || '').trim();
  const logo = (html.match(/(?:src|href)="(\/uploads\/[^"]*school_logo[^"]*)"/i)?.[1] || '');
  const descBlock = html.match(/School Info[\s\S]{0,2000}?<\/p>/i)?.[0] || '';
  const description = decode(descBlock.replace(/^School Info\s*/i, '')).slice(0, 1800);
  const featBlock = html.match(/<div class="listed_features">([\s\S]*?)<\/div>\s*<\/div>/i)?.[1]
    || html.match(/Features([\s\S]{0,2400}?)Location/i)?.[1] || '';
  // Only features explicitly marked with icon-checkmark (not icon-cancel).
  const features: string[] = [];
  const featRe = /<div><span>([^<]+)<\/span><i class="icon-checkmark"><\/i><\/div>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = featRe.exec(featBlock))) {
    const f = decode(fm[1]);
    if (f && !features.includes(f)) features.push(f);
  }
  const curriculum = [
    features.includes('O-Level') ? 'NECTA O-Level' : '',
    features.includes('A-Level') ? 'NECTA A-Level' : '',
    features.includes('Primary') ? 'NECTA Primary' : '',
    features.includes('Nursery') ? 'Pre-primary' : '',
  ].filter(Boolean).join(', ') || null;
  return { phone, email, logo: logo ? `${BASE}${logo}` : null, description, features, curriculum };
}

async function main() {
  const regions = regionArg ? regionArg.split(',') : REGIONS;
  console.log(`Importing schools from ${regions.length} regions (${APPLY ? 'APPLY' : 'dry run'})`);

  let found = 0, saved = 0, skipped = 0;
  const seen = new Set<string>();

  for (const region of regions) {
    const pathRegion = region.replace(/\s+/g, '-');
    for (let page = 1; page <= 8; page++) {
      const url = `${BASE}/schools-in-${pathRegion}${page > 1 ? `?page=${page}` : ''}`;
      const html = await get(url);
      const listings = parseListings(html, region);
      if (listings.length === 0) break;

      for (const l of listings) {
        const slug = slugify(l.name);
        if (seen.has(slug)) { skipped++; continue; }
        seen.add(slug);

        const profileHtml = await get(l.profile);
        const p = parseProfile(profileHtml);
        found++;

        console.log(`  ${l.name} | ${l.region}, ${l.district} | ${p.phone || '-'} | ${p.features.join(', ')}`);
        if (!APPLY) continue;

        await prisma.school.upsert({
          where: { slug },
          create: {
            slug,
            name: l.name,
            type: schoolType(l.name),
            region: l.region || region.replace(/-/g, ' '),
            district: l.district || null,
            phone: p.phone || null,
            email: p.email || null,
            description: p.description || null,
            curriculum: p.curriculum,
            features: p.features.length ? JSON.stringify(p.features) : null,
            logoUrl: p.logo,
            coverUrl: null,
            sourceUrl: l.profile,
            published: true,
          },
          update: {
            name: l.name,
            region: l.region || region.replace(/-/g, ' '),
            district: l.district || null,
            phone: p.phone || null,
            email: p.email || null,
            description: p.description || null,
            curriculum: p.curriculum,
            features: p.features.length ? JSON.stringify(p.features) : null,
            logoUrl: p.logo,
            sourceUrl: l.profile,
          },
        });
        saved++;
      }
    }
  }

  console.log(APPLY ? `Imported ${saved} schools (${skipped} duplicates)` : `Dry run — ${found} schools found`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
