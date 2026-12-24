/**
 * Daily Kenya job ingestion from MyJobMag public RSS feeds.
 *
 * Feeds (officially listed at https://www.myjobmag.co.ke/feeds/):
 *  - jobsxml_by_categories.xml : title/position, company, location, pubDate,
 *    expiryDate, description — but links contain `?id=` which robots disallows.
 *  - jobsxml.xml                : canonical `/jobs/<slug>` links + pubDate.
 * We join the two feeds by pubDate (identical timestamps) and NEVER request
 * the disallowed `?id=` URLs. Only source-published facts are stored.
 *
 * Usage: npx tsx scripts/jobs/ingest-myjobmag.ts [--apply]
 */
import { PrismaClient } from '@prisma/client';
import { slugify } from '../../src/lib/slug';

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const BASE = 'https://www.myjobmag.co.ke';
const FEED_DETAILS = `${BASE}/jobsxml_by_categories.xml`;
const FEED_LINKS = `${BASE}/jobsxml.xml`;

type Item = Record<string, string>;

async function feed(url: string): Promise<Item[]> {
  const res = await fetch(url, { signal: AbortSignal.timeout(30_000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfJobs/1.0)' } });
  if (!res.ok) throw new Error(`MyJobMag feed ${res.status}: ${url}`);
  // Source declares iso-8859-1; decode bytes accordingly.
  const xml = new TextDecoder('iso-8859-1').decode(Buffer.from(await res.arrayBuffer()));
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map((m) => {
    const item: Item = {};
    for (const tag of ['title', 'position', 'company', 'location', 'industry', 'link', 'guid', 'pubDate', 'expiryDate', 'description']) {
      const re = new RegExp(`<${tag}(?:\\s[^>]*)?>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`, 'i');
      item[tag] = (m[1].match(re)?.[1] || '').trim();
    }
    return item;
  });
}

const MOJIBAKE: [RegExp, string][] = [
  [/\u00c3\u00a2\u00c2\u20ac\u00c2\u201c/g, '–'], [/\u00c3\u00a2\u00c2\u20ac\u00c2\u2019/g, '’'],
  [/\u00c3\u00a2\u00c2\u0080\u00c2\u0093/g, '–'], [/\u00c3\u00a2\u00c2\u0080\u00c2\u0094/g, '—'],
  [/\u00c3\u00a2\u00c2\u0080\u00c2\u0099/g, '’'], [/\u00c3\u00a2\u00c2\u0080\u00c2\u009c/g, '“'],
  [/\u00e2\u0080\u0093/g, '–'], [/\u00e2\u0080\u0094/g, '—'], [/\u00e2\u0080\u0099/g, '’'],
  [/\u00e2\u0080\u009c/g, '“'], [/\u00e2\u0080\u009d/g, '”'], [/\u00e2\u0080\u00af/g, ' '],
  [/\u00c2\u00a0/g, ' '], [/\u00c2 /g, ' '], [/\u00c2\u00ae/g, '®'], [/\u00c2\u00a3/g, '£'],
  [/\u00c3\u00a9/g, 'é'], [/\u00c3\u00a8/g, 'è'], [/\u00c3\u00a1/g, 'á'], [/\u00c3\u00bc/g, 'ü'], [/\u00c3\u00b6/g, 'ö'],
];

const strip = (html: string) => MOJIBAKE.reduce((v, [re, to]) => v.replace(re, to), html)
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/(p|li|div|h[1-6]|tr)>/gi, '\n')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;|&#039;/g, "'").replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

async function main() {
  const [detailItems, linkItems] = await Promise.all([feed(FEED_DETAILS), feed(FEED_LINKS)]);
  const now = Date.now();
  const rows: { key: string; title: string; company: string; location: string; description: string; url: string; postedAt: Date; validThrough: Date | null }[] = [];
  for (const it of detailItems) {
    const expiry = it.expiryDate ? new Date(it.expiryDate).getTime() : NaN;
    if (Number.isFinite(expiry) && expiry < now) continue; // deadline passed
    const title = strip(it.position || it.title || '');
    if (!title) continue;
    // In this feed <company> is often the recruiting agency; the actual
    // employer is the part of <title> after " at ".
    const fullTitle = strip(it.title || '');
    const employer = fullTitle.includes(' at ') ? fullTitle.split(' at ').pop()!.trim() : strip(it.company || '');
    const recruiter = strip(it.company || '');
    const company = employer || recruiter;
    if (!company) continue;
    const companySlug = slugify(company);
    const canonical = linkItems.find((l) => {
      const link = l.link || l.guid;
      return link.startsWith(`${BASE}/jobs/`) && slugify(link).includes(companySlug);
    });
    const url = canonical?.link || canonical?.guid || '';
    if (!url.startsWith(`${BASE}/jobs/`)) continue; // never use the disallowed ?id= URL
    rows.push({
      key: `myjobmag:${url.split('/').pop()}`, title, company,
      location: strip(it.location || '') || 'Kenya',
      description: [
        strip(it.description).slice(0, 11000) || title,
        recruiter && recruiter !== company ? `Recruiter: ${recruiter}` : '',
        `Closing: ${it.expiryDate || 'not stated'}`,
      ].filter(Boolean).join('\n\n').slice(0, 12000),
      url, postedAt: new Date(it.pubDate), validThrough: it.expiryDate && !Number.isNaN(Date.parse(it.expiryDate)) ? new Date(it.expiryDate) : null,
    });
  }
  console.log(`[myjobmag] ${detailItems.length} feed items, ${rows.length} open with canonical links`);
  const keys: string[] = [];
  for (const r of rows.slice(0, 100)) {
    keys.push(r.key);
    console.log(`  ${r.title} | ${r.company} | ${r.location} | ${r.postedAt.toISOString().slice(0, 10)}`);
    if (!APPLY) continue;
    const data = {
      slug: `${slugify(r.title)}-myjobmag-${r.key.split(':')[1]}`.slice(0, 140),
      sourceKey: r.key, title: r.title, company: r.company,
      location: r.location, country: 'Kenya', category: null, employmentType: null, salary: null,
      description: r.description, applyUrl: r.url, sourceUrl: r.url,
      source: 'MyJobMag', postedAt: r.postedAt, validThrough: r.validThrough,
    };
    await prisma.job.upsert({ where: { sourceKey: r.key }, create: data, update: data });
  }
  if (APPLY) {
    const removed = await prisma.job.deleteMany({ where: { source: 'MyJobMag', sourceKey: { notIn: keys } } });
    console.log(`[myjobmag] saved ${Math.min(100, rows.length)}, removed ${removed.count} expired jobs`);
  }
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
