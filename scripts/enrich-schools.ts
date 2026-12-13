/**
 * Enrich every imported school with ALL details available on its
 * school.co.tz profile page: both phone numbers, physical address + P.O. Box,
 * Facebook/Twitter links, email, description, curriculum, features and logo.
 *
 * Usage:
 *   set -a; source .env; set +a
 *   npx tsx scripts/enrich-schools.ts            # dry run
 *   npx tsx scripts/enrich-schools.ts --apply    # write to DB
 */
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { prisma } from '../src/lib/prisma';

const exec = promisify(execFile);
const APPLY = process.argv.includes('--apply');
const LIMIT_ARG = process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1];

function decode(s: string): string {
  return s.replace(/&amp;/g, '&').replace(/&#039;|&#39;/g, "'").replace(/&quot;/g, '"')
    .replace(/&nbsp;/g, ' ').replace(/&#8211;/g, '-').replace(/<[^>]+>/g, '').trim();
}

async function get(url: string): Promise<string> {
  try {
    const { stdout } = await exec('curl', ['-sL', '--max-time', '40', url], { maxBuffer: 12 * 1024 * 1024 });
    return stdout;
  } catch { return ''; }
}

function parseProfile(html: string) {
  // Meta description contains: "<Name> - <District>, The school is located at <address>, <description>"
  const meta = html.match(/<meta name="description" content="([^"]+)"/i)?.[1] || '';
  const metaText = decode(meta);
  const located = metaText.match(/The school is located at ([^,]+)/i)?.[1]?.trim() || '';

  const phones = Array.from(html.matchAll(/href="tel:([^"]+)"/gi)).map((m) => m[1].replace(/\s/g, '')).filter(Boolean);
  const email = (html.match(/href="mailto:([^"]+)"/i)?.[1] || '').trim();
  // Website link lives in the contacts block as "School Website".
  const website = (html.match(/href="(https?:\/\/[^"]+)"[^>]*>\s*School Website\s*</i)?.[1] || '').trim() || null;
  const pobox = decode(html.match(/<div class="pobox">([\s\S]*?)<\/div>/i)?.[1] || '');

  const fbRaw = html.match(/<i class="icon-facebook"><\/i>\s*<a href="([^"]+)"[^>]*>/i)?.[1] || '';
  const twRaw = html.match(/<i class="icon-twitter"><\/i>\s*<a href="([^"]+)"[^>]*>/i)?.[1] || '';
  const facebookUrl = fbRaw && fbRaw !== '#' && /^https?:/i.test(fbRaw) ? fbRaw : null;
  const twitterUrl = twRaw && twRaw !== '#' && /^https?:/i.test(twRaw) ? twRaw : null;

  const logo = (html.match(/(?:src|href)="(\/uploads\/[^"]*school_logo[^"]*)"/i)?.[1] || '');

  const descBlock = html.match(/<div class="aboutSchool">([\s\S]*?)<\/div>\s*<\/div>/i)?.[1] || '';
  const description = decode(descBlock).replace(/^School Info\s*/i, '').slice(0, 2500);

  const featBlock = html.match(/<div class="listed_features">([\s\S]*?)<\/div>\s*<\/div>/i)?.[1] || '';
  const features: string[] = [];
  const featRe = /<div><span>([^<]+)<\/span><i class="icon-checkmark"><\/i><\/div>/gi;
  let fm: RegExpExecArray | null;
  while ((fm = featRe.exec(featBlock))) {
    const f = decode(fm[1]);
    if (f && !features.includes(f)) features.push(f);
  }

  const curriculum = [
    features.some((f) => /o.level/i.test(f)) ? 'NECTA O-Level' : '',
    features.some((f) => /a.level/i.test(f)) ? 'NECTA A-Level' : '',
    features.some((f) => /primary/i.test(f)) ? 'NECTA Primary' : '',
    features.some((f) => /nursery|daycare/i.test(f)) ? 'Pre-primary' : '',
  ].filter(Boolean).join(', ') || null;

  const address = [located, pobox].filter(Boolean).join(' · ').slice(0, 300) || null;

  return {
    phone: phones[0] || null,
    phone2: phones[1] || null,
    email: email || null,
    website,
    address,
    facebookUrl,
    twitterUrl,
    logoUrl: logo ? `https://www.school.co.tz${logo}` : null,
    description: description || null,
    curriculum,
    features: features.length ? JSON.stringify(features) : null,
  };
}

async function main() {
  const where = APPLY || true ? {} : {};
  let schools = await prisma.school.findMany({
    where, select: { id: true, slug: true, name: true, sourceUrl: true, region: true }, orderBy: { name: 'asc' },
  });
  if (LIMIT_ARG) schools = schools.slice(0, Number(LIMIT_ARG));
  console.log(`Enriching ${schools.length} schools (${APPLY ? 'APPLY' : 'dry run'})`);

  let done = 0, failed = 0;
  for (const s of schools) {
    if (!s.sourceUrl) { failed++; continue; }
    const html = await get(s.sourceUrl);
    if (!html || !/school-profile/i.test(html)) { console.log(`  [no page] ${s.name}`); failed++; continue; }
    const d = parseProfile(html);
    console.log(`  ${s.name} | ${d.phone || '-'} / ${d.phone2 || '-'} | ${d.address || '-'} | ${d.features ? JSON.parse(d.features).join(', ') : '-'}`);
    if (APPLY) {
      await prisma.school.update({ where: { id: s.id }, data: d });
      done++;
    }
  }
  console.log(APPLY ? `Enriched ${done}, failed ${failed}` : `Dry run — ${schools.length} profiles ready`);
  await prisma.$disconnect();
}

main().catch((e) => { console.error(e); process.exit(1); });
