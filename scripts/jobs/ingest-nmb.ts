/**
 * NMB Bank careers importer.
 * Source: https://careers.nmbbank.co.tz/nmb_career/career.aspx
 *
 * The public ASP.NET page renders every open vacancy in HTML (no API/login
 * needed to READ). Applying requires the bank's own login postback, so our
 * apply link points to the public careers page — no fabricated apply URLs.
 * Only published facts are stored.
 *
 * Usage: npx tsx scripts/jobs/ingest-nmb.ts [--apply]
 */
import { PrismaClient } from '@prisma/client';
import { slugify } from '../../src/lib/slug';

const prisma = new PrismaClient();
const APPLY = process.argv.includes('--apply');
const URL = 'https://careers.nmbbank.co.tz/nmb_career/career.aspx';
const COMPANY = 'NMB Bank Plc';

function decode(s: string): string {
  return s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#39;|&#039;/g, "'")
    .replace(/[ \t]+/g, ' ').replace(/\s+/g, ' ').trim();
}

function span(html: string, id: string): string {
  const m = html.match(new RegExp(`<span id="${id}"[^>]*>([\\s\\S]*?)</span>`, 'i'));
  return m ? decode(m[1]) : '';
}

function parseDate(raw: string): Date | null {
  const m = raw.match(/(\d{1,2})-([A-Za-z]{3})-(\d{4})/);
  if (!m) return null;
  const months: Record<string, number> = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
  return new Date(Number(m[3]), months[m[2]] ?? 0, Number(m[1]));
}

type Job = {
  key: string; title: string; location: string; description: string; postedAt: Date; validThrough: Date | null;
};

function parse(html: string): Job[] {
  const out: Job[] = [];
  // One card per index: dlVaanciesList_objlblVacancyTitle_<n>
  const ids = [...html.matchAll(/<span id="dlVaanciesList_objlblVacancyTitle_(\d+)"[^>]*>([\s\S]*?)<\/span>/gi)]
    .map((m) => Number(m[1]));
  for (const i of new Set(ids)) {
    const p = `dlVaanciesList_objlbl`;
    const fullTitle = span(html, `${p}VacancyTitle_${i}`);
    if (!fullTitle) continue;
    const positions = fullTitle.match(/\((\d+)\s*Position\(s\)\)/);
    const title = fullTitle.replace(/\s*\(\d+\s*Position\(s\)\)\s*$/, '').trim();
    const location = span(html, `${p}JobLocation_${i}`) || 'Tanzania';
    const purpose = span(html, `${p}JobDiscription_${i}`);
    const duties = span(html, `${p}Responsblity_${i}`);
    const skills = span(html, `${p}Skill_${i}`);
    const quals = span(html, `${p}Qualification_${i}`);
    const opened = span(html, `${p}OpeningDate_${i}`);
    const closes = span(html, `${p}ClosingDate_${i}`);
    const postedAt = parseDate(opened) || new Date();
    const description = [
      `Job purpose: ${purpose}`,
      duties ? `Main responsibilities: ${duties}` : '',
      skills ? `Knowledge and skills: ${skills}` : '',
      quals ? `Qualifications and experience: ${quals}` : '',
      `Opened: ${opened} · Closing: ${closes}${positions ? ` · Posts: ${positions[1]}` : ''}`,
      'Apply through the NMB Bank careers page (bank login required).',
    ].filter(Boolean).join('\n\n').slice(0, 12000);
    out.push({ key: `nmb:${slugify(title)}-${slugify(opened || 'nmb')}`, title, location, description, postedAt, validThrough: parseDate(closes) });
  }
  return out;
}

async function main() {
  const res = await fetch(URL, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfJobs/1.0)' }, signal: AbortSignal.timeout(25_000) });
  if (!res.ok) throw new Error(`NMB careers ${res.status}`);
  const jobs = parse(await res.text());
  console.log(`[nmb] ${jobs.length} open vacancies`);
  const keys: string[] = [];
  for (const j of jobs) {
    keys.push(j.key);
    console.log(`  ${j.title} | ${j.location} | ${j.postedAt.toISOString().slice(0, 10)}`);
    if (!APPLY) continue;
    const data = {
      slug: `${slugify(j.title)}-nmb-${j.postedAt.toISOString().slice(0, 10)}`.slice(0, 140),
      sourceKey: j.key, title: j.title, company: COMPANY, location: j.location,
      country: 'Tanzania', category: null, employmentType: null, salary: null,
      description: j.description, applyUrl: URL, sourceUrl: URL,
      source: 'NMB Bank', postedAt: j.postedAt, validThrough: j.validThrough,
    };
    await prisma.job.upsert({ where: { sourceKey: j.key }, create: data, update: data });
  }
  if (APPLY) {
    const removed = await prisma.job.deleteMany({ where: { source: 'NMB Bank', sourceKey: { notIn: keys } } });
    console.log(`[nmb] saved ${jobs.length}, removed ${removed.count} closed jobs`);
  }
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
