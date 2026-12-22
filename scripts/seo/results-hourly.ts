/**
 * Hourly NECTA results SEO engine.
 *
 * Uses the SAME tokenharbor.ai OpenAI-compatible API + model as scripts/seo/generate.ts
 * (DEEPSEEK_API_KEY / DEEPSEEK_BASE_URL / DEEPSEEK_MODEL).
 *
 * Each run:
 *   1. Picks the next under-covered target page (exam + region/district/school, or the
 *      exam landing page before results are ingested).
 *   2. Generates one SEO article (title, meta, FAQ, HTML body) via the AI writer.
 *   3. Publishes it into SeoArticle (rendered at /learn/[slug]), skipping duplicates.
 *   4. Records the run + engagement snapshot in data/seo/results-hourly-log.json and
 *      writes a strategy note for the next prompt (tracks views + keyword metrics).
 *
 * Cron (every hour):
 *   0 * * * * cd /www/wwwroot/zevpdf.com && npx tsx scripts/seo/results-hourly.ts >> /var/log/zevpdf-results-seo.log 2>&1
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { prisma } from '../../src/lib/prisma';

const API_KEY = process.env.DEEPSEEK_API_KEY ?? process.env.TOKENHARBOR_API_KEY ?? '';
const BASE_URL = (process.env.DEEPSEEK_BASE_URL ?? 'https://tokenharbor.ai/v1').replace(/\/+$/, '');
const MODEL = process.env.DEEPSEEK_MODEL ?? 'deepseek-v4.1-flash:free';

const LOG_PATH = path.resolve(process.cwd(), 'data', 'seo', 'results-hourly-log.json');
const STRATEGY_PATH = path.resolve(process.cwd(), 'data', 'seo', 'results-strategy.json');

type Target = { key: string; slug: string; exam: 'standard-4' | 'form-2'; title: string; keyword: string; context: string };

type LogEntry = { at: string; target: string; slug: string; ok: boolean; error?: string };

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(file, 'utf8')) as T; } catch { return fallback; }
}

async function writeJson(file: string, value: unknown) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(value, null, 2));
}

async function callWriter(system: string, user: string): Promise<string> {
  if (!API_KEY) throw new Error('DEEPSEEK_API_KEY / TOKENHARBOR_API_KEY is not set');
  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${API_KEY}` },
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.7,
      max_tokens: 7000,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`writer ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const json = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
  return json.choices?.[0]?.message?.content ?? '';
}

function extractJson(raw: string): Record<string, unknown> | null {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  try { return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>; } catch { return null; }
}

function slugify(v: string) {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90);
}

/** Build the next target from what results exist (or the landing pages before ingestion). */
async function pickTarget(): Promise<Target> {
  const [stdRegions, f2Regions, existing] = await Promise.all([
    prisma.nectaResultStandard4.groupBy({ by: ['regionCode', 'regionName'], where: { examYear: 2025 }, _count: { regionCode: true }, orderBy: { _count: { regionCode: 'desc' } }, take: 40 }),
    prisma.nectaResultForm2.groupBy({ by: ['regionCode', 'regionName'], where: { examYear: 2025 }, _count: { regionCode: true }, orderBy: { _count: { regionCode: 'desc' } }, take: 40 }),
    prisma.seoArticle.findMany({ where: { category: 'NECTA Results' }, select: { slug: true } }),
  ]);
  const taken = new Set(existing.map((a) => a.slug));

  const candidates: Target[] = [];
  for (const r of stdRegions) {
    const title = `Matokeo ya Darasa la Nne 2025 — ${r.regionName} (Standard 4 Results)`;
    const slug = slugify(`matokeo-darasa-la-nne-2025-${r.regionName}-${r.regionCode}`);
    candidates.push({
      key: `standard-4:${r.regionCode}`, slug, exam: 'standard-4', title,
      keyword: `matokeo ya darasa la nne 2025 ${r.regionName.toLowerCase()}`,
      context: `Standard 4 (Darasa la Nne) 2025 results for ${r.regionName} region — ${r._count.regionCode} results rows in our database.`,
    });
  }
  for (const r of f2Regions) {
    const title = `Matokeo ya Kidato cha Pili 2025 — ${r.regionName} (Form 2 Results)`;
    const slug = slugify(`matokeo-kidato-cha-pili-2025-${r.regionName}-${r.regionCode}`);
    candidates.push({
      key: `form-2:${r.regionCode}`, slug, exam: 'form-2', title,
      keyword: `matokeo ya kidato cha pili 2025 ${r.regionName.toLowerCase()}`,
      context: `Form 2 (Kidato cha Pili) 2025 results for ${r.regionName} region — ${r._count.regionCode} results rows in our database.`,
    });
  }

  const next = candidates.find((c) => !taken.has(c.slug));
  if (next) return next;

  // Before results are ingested (or once all region pages exist), land the exam hubs.
  const fallback: Target[] = [
    { key: 'hub:standard-4', slug: 'matokeo-ya-darasa-la-nne-2025', exam: 'standard-4', title: 'Matokeo ya Darasa la Nne 2025 — Standard 4 Results', keyword: 'matokeo ya darasa la nne 2025', context: 'NESS 2025 Standard 4 results hub. Results are released around 11:00 EAT; show how to check by region, district and school.' },
    { key: 'hub:form-2', slug: 'matokeo-ya-kidato-cha-pili-2025', exam: 'form-2', title: 'Matokeo ya Kidato cha Pili 2025 — Form 2 Results', keyword: 'matokeo ya kidato cha pili 2025', context: 'FTNA 2025 Form 2 results hub. Results are released around 11:00 EAT; explain how to check results by region, district and school.' },
  ];
  for (const f of fallback) {
    if (!taken.has(f.slug)) return f;
  }
  // Everything covered — refresh the top region with a year/update angle.
  const base = candidates[0] ?? fallback[0];
  const week = Math.floor(Date.now() / (7 * 864e5));
  return { ...base, slug: `${base.slug}-${week}`, title: `${base.title} — update` };
}

async function main() {
  const target = await pickTarget();
  const log = await readJson<LogEntry[]>(LOG_PATH, []);
  const strategy = await readJson<{ notes?: string[]; updatedAt?: string }>(STRATEGY_PATH, { notes: [] });
  const strategyHint = (strategy.notes ?? []).slice(-5).join('\n') || 'No prior engagement notes yet.';

  const article = await callWriter(
    'You are an expert Tanzanian SEO writer for zevpdf.com. Write original, accurate, helpful content in Swahili and English. Never invent specific student results or scores you were not given. Return ONLY JSON.',
    `Write an SEO article for the page: ${target.title}
Target keyword: "${target.keyword}"
Context: ${target.context}
Internal links to include: /results/standard-4, /results/form-2, /cv/tz/cv-checker, /cv/tz/application-emails, /jobs
Engagement strategy notes from previous runs: ${strategyHint}

Return JSON with keys:
{"title":"...","metaTitle":"... (<=60 chars)","metaDescription":"... (<=155 chars)","h1":"...","excerpt":"...","body":"sanitised HTML with h2/h3/p/ul/ol/li/a, >=900 words, Swahili first then English summary section","faq":[{"question":"...","answer":"..."}],"secondaryKeywords":["..."]}`
  );

  const parsed = extractJson(article);
  if (!parsed || !parsed.body) {
    console.error('[results-seo] raw writer length', article.length, 'head', article.slice(0, 160), 'tail', article.slice(-160));
    throw new Error('Writer returned no usable JSON');
  }

  const slug = target.slug;
  const body = String(parsed.body);
  const wordCount = body.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length;

  await prisma.seoArticle.upsert({
    where: { slug },
    create: {
      slug,
      title: String(parsed.title ?? target.title),
      metaTitle: String(parsed.metaTitle ?? target.title).slice(0, 70),
      metaDescription: String(parsed.metaDescription ?? '').slice(0, 180),
      h1: String(parsed.h1 ?? target.title),
      excerpt: String(parsed.excerpt ?? ''),
      body,
      faq: JSON.stringify(Array.isArray(parsed.faq) ? parsed.faq : []),
      primaryKeyword: target.keyword,
      secondaryKeywords: Array.isArray(parsed.secondaryKeywords) ? parsed.secondaryKeywords.join(', ') : '',
      wordCount,
      category: 'NECTA Results',
      status: 'PUBLISHED',
    },
    update: {
      title: String(parsed.title ?? target.title),
      metaTitle: String(parsed.metaTitle ?? target.title).slice(0, 70),
      metaDescription: String(parsed.metaDescription ?? '').slice(0, 180),
      h1: String(parsed.h1 ?? target.title),
      excerpt: String(parsed.excerpt ?? ''),
      body,
      faq: JSON.stringify(Array.isArray(parsed.faq) ? parsed.faq : []),
      wordCount,
      status: 'PUBLISHED',
    },
  });

  log.push({ at: new Date().toISOString(), target: target.key, slug, ok: true });
  await writeJson(LOG_PATH, log.slice(-500));

  // Engagement + strategy snapshot: best-performing results articles by views + keyword clicks.
  const articles = await prisma.seoArticle.findMany({
    where: { category: 'NECTA Results', status: 'PUBLISHED' },
    select: { slug: true, primaryKeyword: true, views: true, publishedAt: true },
    orderBy: { views: 'desc' },
    take: 10,
  });
  const metrics = await prisma.seoKeywordMetric.findMany({
    where: { date: { gte: new Date(Date.now() - 7 * 864e5) } },
    orderBy: [{ clicks: 'desc' }, { impressions: 'desc' }],
    take: 10,
    include: { keyword: { select: { term: true } } },
  });
  const notes: string[] = [];
  if (articles.length) {
    notes.push(`Top results articles by views: ${articles.slice(0, 5).map((a) => `${a.primaryKeyword} (${a.views})`).join('; ')}`);
  }
  if (metrics.length) {
    notes.push(`Top GSC keywords (7d): ${metrics.slice(0, 5).map((m) => `${m.keyword.term} clicks=${m.clicks} impr=${m.impressions} pos=${m.position ?? '?'}`).join('; ')}`);
  }
  notes.push(`Published ${target.slug}; total results articles: ${await prisma.seoArticle.count({ where: { category: 'NECTA Results' } })}`);
  await writeJson(STRATEGY_PATH, { updatedAt: new Date().toISOString(), notes: notes.slice(-12) });

  console.log(`[results-seo] published ${slug} (${wordCount} words)`);
}

main()
  .catch(async (err) => {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[results-seo] failed:', message);
    const log = await readJson<LogEntry[]>(LOG_PATH, []);
    log.push({ at: new Date().toISOString(), target: 'unknown', slug: '', ok: false, error: message });
    await writeJson(LOG_PATH, log.slice(-500));
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
