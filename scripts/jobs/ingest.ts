/**
 * Daily job ingestion from public job APIs.
 * Facts (title, company, location, salary, description, apply link) come only
 * from the source API. Remote OK's terms require a visible source link — the
 * /jobs/[slug] page includes it and links back without nofollow.
 *
 * Usage: npx tsx scripts/jobs/ingest.ts
 */
import { PrismaClient } from '@prisma/client';
import { slugify } from '../../src/lib/slug';

const prisma = new PrismaClient();

const MOJIBAKE: [RegExp, string][] = [
  [/\u00e2\u0080\u0093/g, '–'], [/\u00e2\u0080\u0094/g, '—'],
  [/\u00e2\u0080\u0099/g, '’'], [/\u00e2\u0080\u009c/g, '“'], [/\u00e2\u0080\u009d/g, '”'],
  [/\u00e2\u0080\u00af/g, ' '], [/\u00e2\u0084\u00a2/g, '™'], [/\u00e2\u0080\u0091/g, '‑'],
  [/\u00e2\u0080\u00a2/g, '•'], [/\u00e2\u0097\u008f/g, '●'], [/\u00c2\u00ae/g, '®'],
  [/\u00e2\u009c\u0085/g, '✅'], [/\u00e2\u009c\u0093/g, '✓'],
  [/\u00e2\u00ad\u0090/g, '⭐'], [/\u00f0\u009f\u00a7\u0091/g, '🧑'], [/\u00f0\u009f\u008e\u00a8/g, '🎨'],
  [/\u00f0\u009f\u0099\u008f/g, '🙏'], [/\u00f0\u009f\u00a7 /g, '🧠'], [/\u00f0\u009f\u008c\u008e/g, '🌎'],
  [/\u00e2\u0080\u008b/g, ''], [/\u00e2\u0080\u008c/g, ''], [/\u00e2\u0080\u008e/g, ''],
  [/\u00c2\u00a0/g, ' '], [/\u00c2 /g, ' '], [/\u00c2\u00a3/g, '£'],
  [/\u00c3\u00a9/g, 'é'], [/\u00c3\u00a8/g, 'è'], [/\u00c3\u00a1/g, 'á'],
  [/\u00c3\u00bc/g, 'ü'], [/\u00c3\u00b6/g, 'ö'], [/\u00c3\u0091/g, 'Ñ'],
];
const decodeMojibake = (s: string) => MOJIBAKE.reduce((v, [re, to]) => v.replace(re, to), s);

const strip = (html: string) => decodeMojibake(html)
  .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&#039;/g, "'")
  .replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

function countryOf(location: string): string {
  const l = location.toLowerCase();
  const names = [
    'south africa','kenya','uganda','rwanda','burundi','zimbabwe','egypt','morocco',
    'nigeria','ghana','zambia','malawi','ethiopia','tanzania','senegal','cameroon',
    'angola','botswana','namibia','mozambique','tunisia','algeria','libya','sudan',
  ];
  return names.find((n) => l.includes(n))?.replace(/\b\w/g, (c) => c.toUpperCase()) || 'Worldwide';
}

async function fetchJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfJobs/1.0)' }, signal: AbortSignal.timeout(30_000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

type Row = {
  sourceKey: string; title: string; company: string; location: string; country: string;
  category: string | null; employmentType: string | null; salary: string | null;
  description: string; applyUrl: string; sourceUrl: string; source: string; postedAt: Date;
};

async function main() {
  const rows: Row[] = [];

  // Remotive public API.
  try {
    const data = await fetchJson('https://remotive.com/api/remote-jobs?limit=100') as { jobs?: Record<string, unknown>[] };
    for (const j of data.jobs || []) {
      const title = String(j.title || '').trim();
      if (!title) continue;
      const url = String(j.url || '');
      const location = String(j.candidate_required_location || 'Remote');
      rows.push({
        sourceKey: `remotive:${j.id}`, title, company: String(j.company_name || 'Employer'),
        location, country: countryOf(location), category: j.category ? String(j.category) : null,
        employmentType: j.job_type ? String(j.job_type) : null,
        salary: j.salary ? String(j.salary).slice(0, 120) : null,
        description: strip(String(j.description || '')).slice(0, 12000),
        applyUrl: url, sourceUrl: url, source: 'Remotive',
        postedAt: new Date(String(j.publication_date || Date.now())),
      });
    }
  } catch (e) { console.error('[jobs] Remotive failed:', e instanceof Error ? e.message : e); }

  // Remote OK public API — first element is metadata terms, skip it.
  try {
    const data = await fetchJson('https://remoteok.com/api') as Record<string, unknown>[];
    for (const j of data.slice(1, 101)) {
      const title = String(j.position || '').trim();
      if (!title) continue;
      const url = String(j.url || j.apply_url || '');
      const location = String(j.location || 'Remote');
      const salary = j.salary_min ? `${j.salary_min}-${j.salary_max ?? ''}` : null;
      rows.push({
        sourceKey: `remoteok:${j.id}`, title, company: String(j.company || 'Employer'),
        location, country: countryOf(location), category: Array.isArray(j.tags) ? String((j.tags as string[])[0] || '') : null,
        employmentType: null, salary: salary ? String(salary).slice(0, 120) : null,
        description: strip(String(j.description || '')).slice(0, 12000),
        applyUrl: String(j.apply_url || url), sourceUrl: url, source: 'Remote OK',
        postedAt: new Date(Number(j.epoch || Date.now() / 1000) * 1000),
      });
    }
  } catch (e) { console.error('[jobs] Remote OK failed:', e instanceof Error ? e.message : e); }

  let created = 0;
  for (const r of rows) {
    if (!r.applyUrl || !r.description) continue;
    const slug = `${slugify(r.title)}-${slugify(String(r.sourceKey).split(':')[1])}`.slice(0, 120);
    await prisma.job.upsert({
      where: { sourceKey: r.sourceKey },
      create: { ...r, slug },
      update: {}, // never overwrite real source data on re-run
    });
    created++;
  }
  console.log(`[jobs] ingested ${created} of ${rows.length} rows; total ${await prisma.job.count()}`);
  await prisma.$disconnect();
}

main().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
