/**
 * Mabumbe.TZ job ingestion (https://mabumbe.tz/jobs/).
 *
 * Discover public vacancy URLs via https://mabumbe.tz/jobs/feed/ (RSS), then
 * read the page's schema.org JobPosting JSON-LD for authoritative fields only:
 * title, hiringOrganization, jobLocation, employmentType, datePosted,
 * validThrough and description. No invented salary, category or deadline.
 *
 * Usage: npx tsx scripts/jobs/ingest-mabumbe.ts [--apply]
 */
import { PrismaClient } from '@prisma/client';
import { slugify } from '../../src/lib/slug';

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const FEED = 'https://mabumbe.tz/jobs/feed/';

type JsonLd = {
  '@type'?: string;
  title?: string;
  description?: string;
  datePosted?: string;
  validThrough?: string;
  url?: string;
  employmentType?: string | string[];
  hiringOrganization?: { name?: string; sameAs?: string };
  jobLocation?: { address?: { addressLocality?: string; addressRegion?: string; addressCountry?: string } } | Array<{ address?: { addressLocality?: string; addressRegion?: string; addressCountry?: string } }>;
  identifier?: { name?: string; value?: string };
};

const strip = (html?: string | null) => (html || '')
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<\/(p|li|div|h[1-6]|tr)>/gi, '\n')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
  .replace(/&#39;|&#039;/g, "'").replace(/&#8217;/g, "'")
  .replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();

function parseFeed(xml: string): { link: string; pubDate?: string }[] {
  const out: { link: string; pubDate?: string }[] = [];
  for (const m of xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)) {
    const it = m[1];
    const link = (it.match(/<link>\s*([^<\s]+)\s*<\/link>/i) || [])[1];
    const pubDate = (it.match(/<pubDate>\s*([^<]+)\s*<\/pubDate>/i) || [])[1];
    if (link && link.startsWith('https://mabumbe.tz/jobs/')) out.push({ link: link.trim(), pubDate: pubDate?.trim() });
  }
  return out;
}

async function fetchText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfJobsIngest/1.0)' },
    signal: AbortSignal.timeout(25_000),
  });
  if (!res.ok) throw new Error(`${url} => HTTP ${res.status}`);
  return res.text();
}

function parseJobPosting(html: string): JsonLd | null {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const d = JSON.parse(m[1].trim()) as JsonLd | JsonLd[];
      const obj = Array.isArray(d) ? d.find((x) => x['@type'] === 'JobPosting') : d;
      if (obj && obj['@type'] === 'JobPosting') return obj;
    } catch { /* try next block */ }
  }
  return null;
}

async function main() {
  const xml = await fetchText(FEED);
  const items = parseFeed(xml);
  console.log(`[mabumbe] ${items.length} feed items`);
  const rows: ({
    slug: string; sourceKey: string; title: string; company: string; location: string;
    country: string; employmentType: string | null; description: string;
    applyUrl: string; sourceUrl: string; source: string; postedAt: Date; validThrough: Date | null;
  })[] = [];

  for (const it of items) {
    try {
      const html = await fetchText(it.link);
      const ld = parseJobPosting(html);
      if (!ld) continue;
      const title = (ld.title || '').trim();
      const company = (ld.hiringOrganization?.name || '').trim();
      if (!title || !company) continue;
      const locObj = Array.isArray(ld.jobLocation) ? ld.jobLocation[0] : ld.jobLocation;
      const addr = locObj?.address;
      const location = [addr?.addressLocality, addr?.addressRegion].filter(Boolean).join(', ') || 'Tanzania';
      const rawCountry = (addr?.addressCountry || 'TZ').trim().toUpperCase();
      const country = rawCountry === 'TZ' || rawCountry === 'TANZANIA' ? 'Tanzania' : rawCountry;
      const extId = ld.identifier?.value || it.link.split('/').filter(Boolean).pop() || '';
      if (!extId) continue;
      const sourceUrl = (ld.url || it.link).trim();
      const description = strip(ld.description).slice(0, 12_000) || title;
      const employmentType = Array.isArray(ld.employmentType) ? ld.employmentType.join(', ') : (ld.employmentType || null);
      const postedRaw = ld.datePosted || it.pubDate;
      const postedAt = postedRaw && !Number.isNaN(Date.parse(postedRaw)) ? new Date(postedRaw) : new Date();
      rows.push({
        slug: `${slugify(title)}-${slugify(company)}-mabumbe-${slugify(extId)}`.slice(0, 140),
        sourceKey: `mabumbe:${extId}`,
        title, company, location, country, employmentType,
        description,
        applyUrl: sourceUrl, sourceUrl, source: 'Mabumbe.TZ',
        postedAt,
        validThrough: ld.validThrough && !Number.isNaN(Date.parse(ld.validThrough)) ? new Date(ld.validThrough) : null,
      });
    } catch (e) {
      console.log('[mabumbe] skip', it.link, e instanceof Error ? e.message.slice(0, 80) : e);
    }
    await new Promise((r) => setTimeout(r, 120));
  }

  const keys = rows.map((r) => r.sourceKey);
  for (const r of rows) {
    console.log(`  ${r.title} | ${r.company} | ${r.location} | ${r.postedAt.toISOString().slice(0, 10)}`);
    if (APPLY) await prisma.job.upsert({ where: { sourceKey: r.sourceKey }, create: r, update: r });
  }
  if (APPLY) {
    const removed = await prisma.job.deleteMany({ where: { source: 'Mabumbe.TZ', sourceKey: { notIn: keys } } });
    console.log(`[mabumbe] saved ${rows.length}, removed ${removed.count} stale jobs`);
  } else {
    console.log(`[mabumbe] dry run — ${rows.length} ready`);
  }
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
