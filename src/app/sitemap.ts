import type { MetadataRoute } from 'next';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { CV_COUNTRIES, CV_LOCALES, COUNTRY_CONFIG, isCvCountry, isCvLocale, type CvCountry, type CvLocale } from '@/lib/cv/countries';
import { prisma } from '@/lib/prisma';
import { blogPosts } from '@/lib/blogPosts';
import { SITE_URL } from '@/lib/seo';
import { paperSlug, slugify } from '@/lib/slug';
import { schoolTypeSlug, SCHOOL_TYPES } from '@/lib/schools';
import { getLocationPaths } from '@/lib/geo';
import { getResultYears } from '@/lib/nectaResults';

export const revalidate = 3600;

const TOOLS = [
  'merge', 'split', 'compress', 'word-to-pdf', 'pdf-to-word', 'jpg-to-pdf',
  'pdf-to-jpg', 'powerpoint-to-pdf', 'excel-to-pdf', 'html-to-pdf',
  'pdf-to-powerpoint', 'pdf-to-excel', 'rotate-pdf', 'page-numbers',
  'watermark', 'crop-pdf', 'edit-pdf', 'remove-watermark', 'unlock-pdf',
  'protect-pdf', 'sign-pdf', 'redact-pdf', 'compare-pdf', 'organize-pdf',
  'remove-pages', 'extract-pages', 'repair-pdf', 'ocr-pdf', 'pdf-to-pdfa',
  'scan-to-pdf', 'summarize-pdf', 'translate-pdf', 'pdf-to-markdown',
];

/** Static pages with no DB record: use the build timestamp as lastmod. */
const STATIC_LASTMOD = new Date();

function entry(path: string, lastModified: Date, changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'], priority: number): MetadataRoute.Sitemap[number] {
  return { url: `${SITE_URL}${path}`, lastModified, changeFrequency, priority };
}

function cvEntry(
  urlPath: string,
  changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
  priority: number,
  languages?: Record<string, string>,
): MetadataRoute.Sitemap[number] {
  const alternates = languages
    ? {
        languages: Object.fromEntries(
          Object.entries(languages).map(([code, p]) => [code, `${SITE_URL}${p}`]),
        ),
      }
    : undefined;
  return {
    url: `${SITE_URL}${urlPath}`,
    lastModified: STATIC_LASTMOD,
    changeFrequency,
    priority,
    ...(alternates ? { alternates } : {}),
  };
}

const CV_CONTENT_ROOT = path.resolve(process.cwd(), 'content', 'cv');

async function readDirNames(dir: string): Promise<string[]> {
  try {
    return await fs.readdir(dir);
  } catch {
    return [];
  }
}

async function buildCvSitemapEntries(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];

  // Hub and credits page.
  entries.push(
    cvEntry(
      '/cv',
      'weekly',
      0.8,
      Object.fromEntries(
        CV_LOCALES.map((locale: CvLocale) => [locale, locale === 'en' ? '/cv' : `/cv?lang=${locale}`]),
      ),
    ),
  );
  entries.push(cvEntry('/cv/about/credits', 'yearly', 0.3));

  // Country landing guides.
  for (const country of CV_COUNTRIES) {
    const guideLocales: CvLocale[] = [];
    const guideFiles = await readDirNames(path.join(CV_CONTENT_ROOT, 'questions', 'guides', country));
    for (const file of guideFiles) {
      if (!file.endsWith('.json')) continue;
      const code = file.slice(0, -'.json'.length);
      if (isCvLocale(code)) guideLocales.push(code);
    }
    const orderedLocales = guideLocales.length > 0 ? guideLocales : [COUNTRY_CONFIG[country].defaultLocale];
    const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
    const languages = Object.fromEntries(
      orderedLocales.map((locale: CvLocale) => [
        locale,
        locale === defaultLocale ? `/cv/${country}` : `/cv/${country}?lang=${locale}`,
      ]),
    );
    entries.push(cvEntry(`/cv/${country}`, 'monthly', 0.7, languages));
  }

  // Interview question index and job pages derived from JSON files on disk.
  const interviewJobs = new Map<string, { country: CvCountry; job: string; locales: Set<CvLocale> }>();
  const interviewIndexLocales = new Map<CvCountry, Set<CvLocale>>();
  for (const country of CV_COUNTRIES) {
    for (const locale of COUNTRY_CONFIG[country].locales) {
      const dir = path.join(CV_CONTENT_ROOT, 'questions', country, locale);
      const names = await readDirNames(dir);
      for (const name of names) {
        if (!name.endsWith('.json')) continue;
        const job = name.slice(0, -'.json'.length);
        if (!/^[a-z0-9][a-z0-9-]*$/.test(job)) continue;
        const key = `${country}/${job}`;
        const existing = interviewJobs.get(key) ?? { country, job, locales: new Set<CvLocale>() };
        existing.locales.add(locale);
        interviewJobs.set(key, existing);
        const idx = interviewIndexLocales.get(country) ?? new Set<CvLocale>();
        idx.add(locale);
        interviewIndexLocales.set(country, idx);
      }
    }
  }
  for (const [country, locales] of interviewIndexLocales) {
    const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
    const ordered = CV_LOCALES.filter((locale) => locales.has(locale));
    const languages = Object.fromEntries(
      ordered.map((locale) => [
        locale,
        locale === defaultLocale
          ? `/cv/${country}/interview-questions`
          : `/cv/${country}/interview-questions?lang=${locale}`,
      ]),
    );
    entries.push(cvEntry(`/cv/${country}/interview-questions`, 'monthly', 0.65, languages));
  }
  for (const { country, job, locales } of interviewJobs.values()) {
    const defaultLocale = COUNTRY_CONFIG[country].defaultLocale;
    const ordered = CV_LOCALES.filter((locale) => locales.has(locale));
    const languages = Object.fromEntries(
      ordered.map((locale) => [
        locale,
        locale === defaultLocale
          ? `/cv/${country}/interview-questions/${job}`
          : `/cv/${country}/interview-questions/${job}?lang=${locale}`,
      ]),
    );
    entries.push(cvEntry(`/cv/${country}/interview-questions/${job}`, 'monthly', 0.6, languages));
  }

  // Template detail pages: only countries/locales present in each template JSON.
  const templateFiles = await readDirNames(path.join(CV_CONTENT_ROOT, 'templates'));
  for (const file of templateFiles) {
    if (!file.endsWith('.json')) continue;
    const slug = file.slice(0, -'.json'.length);
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) continue;
    try {
      const raw = await fs.readFile(path.join(CV_CONTENT_ROOT, 'templates', file), 'utf8');
      const parsed = JSON.parse(raw) as { localized?: Record<string, Record<string, unknown>> };
      const localized = parsed.localized;
      if (!localized || typeof localized !== 'object') continue;
      for (const [countryKey, byLocale] of Object.entries(localized)) {
        if (!isCvCountry(countryKey) || !byLocale || typeof byLocale !== 'object') continue;
        const availableLocales = CV_LOCALES.filter((locale) => Boolean(byLocale[locale]));
        if (availableLocales.length === 0) continue;
        const defaultLocale = COUNTRY_CONFIG[countryKey].defaultLocale;
        const languages = Object.fromEntries(
          availableLocales.map((locale) => [
            locale,
            locale === defaultLocale
              ? `/cv/${countryKey}/templates/${slug}`
              : `/cv/${countryKey}/templates/${slug}?lang=${locale}`,
          ]),
        );
        entries.push(cvEntry(`/cv/${countryKey}/templates/${slug}`, 'monthly', 0.65, languages));
      }
    } catch {
      // Ignore malformed or unreadable template files so the sitemap still renders.
    }
  }

  // NECTA results pages (Standard 4 & Form 2, 2025): region -> district -> school.
  entries.push(cvEntry('/results', 'hourly', 0.9));
  entries.push(cvEntry('/results/standard-4', 'hourly', 0.9));
  entries.push(cvEntry('/results/form-2', 'hourly', 0.9));
  try {
    const [stdRegions, stdDistricts, stdSchools, f2Regions, f2Districts, f2Schools] = await Promise.all([
      prisma.nectaResultStandard4.groupBy({ by: ['regionCode'], where: { examYear: 2025 } }),
      prisma.nectaResultStandard4.groupBy({ by: ['regionCode', 'districtCode'], where: { examYear: 2025 } }),
      prisma.nectaResultStandard4.groupBy({ by: ['regionCode', 'districtCode', 'schoolCode'], where: { examYear: 2025 } }),
      prisma.nectaResultForm2.groupBy({ by: ['regionCode'], where: { examYear: 2025 } }),
      prisma.nectaResultForm2.groupBy({ by: ['regionCode', 'districtCode'], where: { examYear: 2025 } }),
      prisma.nectaResultForm2.groupBy({ by: ['regionCode', 'districtCode', 'schoolCode'], where: { examYear: 2025 } }),
    ]);
    for (const r of stdRegions) entries.push(cvEntry(`/results/standard-4/${r.regionCode.toLowerCase()}`, 'hourly', 0.8));
    for (const d of stdDistricts) entries.push(cvEntry(`/results/standard-4/${d.regionCode.toLowerCase()}/${d.districtCode.toLowerCase()}`, 'hourly', 0.7));
    for (const s of stdSchools.slice(0, 500)) entries.push(cvEntry(`/results/standard-4/${s.regionCode.toLowerCase()}/${s.districtCode.toLowerCase()}/${s.schoolCode.toLowerCase()}`, 'hourly', 0.6));
    for (const r of f2Regions) entries.push(cvEntry(`/results/form-2/${r.regionCode.toLowerCase()}`, 'hourly', 0.8));
    for (const d of f2Districts) entries.push(cvEntry(`/results/form-2/${d.regionCode.toLowerCase()}/${d.districtCode.toLowerCase()}`, 'hourly', 0.7));
    for (const s of f2Schools.slice(0, 500)) entries.push(cvEntry(`/results/form-2/${s.regionCode.toLowerCase()}/${s.districtCode.toLowerCase()}/${s.schoolCode.toLowerCase()}`, 'hourly', 0.6));
  } catch {
    // DB unavailable during sitemap generation — keep base results entries.
  }

  // ── CV Phase 2 modules (indexable routes with real localized content only) ──
  const cvJson = async (rel: string): Promise<{ localized?: Record<string, Record<string, unknown>> } | null> => {
    try { return JSON.parse(await fs.readFile(path.join(CV_CONTENT_ROOT, rel), 'utf8')); } catch { return null; }
  };
  const cvLangsFor = (locales: Record<string, unknown>, basePath: string, localePrefix = false) => {
    const langs: Record<string, string> = {};
    for (const loc of Object.keys(locales)) {
      if (!CV_LOCALES.includes(loc as CvLocale)) continue;
      langs[loc] = localePrefix ? `/cv/${basePath}?lang=${loc}` : `/cv/${basePath}`;
    }
    langs['x-default'] = localePrefix ? `/cv/${basePath}?lang=en` : `/cv/${basePath}`;
    return langs;
  };
  const phase2: [string, string, string, boolean][] = [
    ['formal-letters', 'letters', 'monthly', true],
    ['application-emails', 'application-emails', 'monthly', true],
    ['portal-checklists', 'checklists', 'weekly', true],
  ];
  for (const [dir, route, freq, localePrefix] of phase2) {
    for (const file of await readDirNames(path.join(CV_CONTENT_ROOT, dir))) {
      if (!file.endsWith('.json') || file.startsWith('_')) continue;
      const slug = file.replace(/\.json$/i, '');
      const data = await cvJson(`${dir}/${file}`);
      if (!data?.localized) continue;
      for (const [country, byLocale] of Object.entries(data.localized)) {
        if (!isCvCountry(country) || !byLocale || !Object.keys(byLocale).length) continue;
        const base = `${country}/${route}/${slug}`;
        entries.push(cvEntry(`/cv/${base}`, freq as MetadataRoute.Sitemap[number]['changeFrequency'], 0.65, cvLangsFor(byLocale, base, localePrefix)));
      }
    }
  }
  // Phase 2 index pages (only for countries with real localized content).
  for (const [dir, route, freq] of [
    ['formal-letters', 'letters', 'monthly'] as const,
    ['application-emails', 'application-emails', 'monthly'] as const,
  ]) {
    const localesByCountry = new Map<string, Set<string>>();
    for (const file of await readDirNames(path.join(CV_CONTENT_ROOT, dir))) {
      if (!file.endsWith('.json')) continue;
      const data = await cvJson(`${dir}/${file}`);
      if (!data?.localized) continue;
      for (const [country, byLocale] of Object.entries(data.localized)) {
        if (!isCvCountry(country) || !byLocale) continue;
        const set = localesByCountry.get(country) ?? new Set<string>();
        for (const loc of Object.keys(byLocale)) if (CV_LOCALES.includes(loc as CvLocale)) set.add(loc);
        localesByCountry.set(country, set);
      }
    }
    for (const [country, set] of localesByCountry) {
      if (!set.size) continue;
      const base = `${country}/${route}`;
      entries.push(cvEntry(`/cv/${base}`, freq, 0.7, cvLangsFor(Object.fromEntries([...set].map((l) => [l, {}])), base, true)));
    }
  }
  // Checklist index pages (country-level) — only when the country has checklist content.
  const checklistIndex = await cvJson('portal-checklists/_index.json');
  if (checklistIndex?.localized) {
    for (const [country, byLocale] of Object.entries(checklistIndex.localized)) {
      if (!isCvCountry(country) || !byLocale || !Object.keys(byLocale).length) continue;
      const base = `${country}/checklists`;
      entries.push(cvEntry(`/cv/${base}`, 'weekly', 0.7, cvLangsFor(byLocale, base, true)));
    }
  }
  // Ajira guides stay DRAFT (notFound until screenshots exist) — never in sitemap.

  return entries;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticPages = [
    '/schools/match', '/schools/rankings', '/schools/results', '/schools/verified', '/schools/badge', '/schools/compare', '/', '/past-papers', '/notes', '/books', '/books-analysis', '/tools',
    '/pricing', '/about', '/contact', '/faq', '/privacy', '/terms',
    '/cookies', '/disclaimer', '/blog', '/schools', '/learn', '/jobs',
  ];
  // Real lastmod dates from the database — no `new Date()` fabricated freshness.
  const [latestPaper, latestResource, papers, resources, schools, resultSchools, articles, countryRows] = await Promise.all([
    prisma.pastPaper.aggregate({ _max: { updatedAt: true } }).catch(() => ({ _max: { updatedAt: null } })),
    prisma.resource.aggregate({ _max: { updatedAt: true } }).catch(() => ({ _max: { updatedAt: null } })),
    prisma.pastPaper.findMany({
      where: { title: { not: '' } },
      select: { id: true, level: true, subject: true, year: true, title: true, updatedAt: true, paperUrl: true },
      orderBy: { updatedAt: 'desc' },
      take: 10000,
    }).catch(() => []),
    prisma.resource.findMany({
      where: { published: true },
      select: { id: true, category: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 10000,
    }).catch(() => []),
    prisma.school.findMany({
      where: { published: true },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 10000,
    }).catch(() => []),
    prisma.school.findMany({
      where: { published: true, nectaResults: { not: null } },
      select: { slug: true, region: true, nectaResults: true },
      take: 3000,
    }).catch(() => []),
    prisma.seoArticle.findMany({
      where: { status: 'PUBLISHED' },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
      take: 5000,
    }).catch(() => []),
    prisma.school.groupBy({ by: ['country'], where: { published: true }, _max: { updatedAt: true } }).catch(() => []),
  ]);

  const paperLastmod = latestPaper._max.updatedAt ?? STATIC_LASTMOD;
  const resourceLastmod = latestResource._max.updatedAt ?? STATIC_LASTMOD;

  const jobs = await prisma.job.findMany({
    where: { postedAt: { gte: new Date(Date.now() - 30 * 864e5) } },
    select: { slug: true, postedAt: true },
    orderBy: { postedAt: 'desc' },
    take: 500,
  }).catch(() => []);

  const [locationPaths, resultYears, cvEntries] = await Promise.all([
    getLocationPaths().catch(() => []),
    getResultYears().catch(() => []),
    buildCvSitemapEntries().catch((err) => {
      console.error('[sitemap] failed to build CV entries', err);
      return [] as MetadataRoute.Sitemap;
    }),
  ]);
  const perSchoolResultPages: MetadataRoute.Sitemap = [];
  const regionResultPaths = new Set<string>();
  for (const row of resultSchools) {
    try {
      const parsed = JSON.parse(row.nectaResults ?? '{}') as Record<string, { year?: number; type?: string }>;
      for (const value of Object.values(parsed)) {
        if (!value || typeof value !== 'object') continue;
        const year = Number(value.year);
        const type = String(value.type ?? '').toLowerCase();
        if (!year || (type !== 'csee' && type !== 'acsee')) continue;
        perSchoolResultPages.push(entry(`/schools/results/${year}/${type}/${row.slug}`, STATIC_LASTMOD, 'monthly', 0.6));
        if (row.region) {
          regionResultPaths.add(`/schools/results/${year}/${type}/region/${slugify(row.region)}`);
        }
      }
    } catch {
      // malformed JSON: skip that school
    }
  }

  const paperPaths = new Set<string>();  for (const p of papers) {
    const level = encodeURIComponent(p.level.toLowerCase().replace(/\s+/g, '-'));
    const subject = encodeURIComponent(p.subject.toLowerCase().replace(/\s+/g, '-'));
    if (level && subject && p.paperUrl) {
      paperPaths.add(`/past-papers/${level}`);
      paperPaths.add(`/past-papers/${level}/${subject}`);
      paperPaths.add(`/past-papers/${level}/${subject}/${paperSlug(p.year, p.title)}`);
    }
  }

  // Swahili mirrors: only pages that actually exist under /sw/*.
  const swPaths: MetadataRoute.Sitemap = [];
  for (const p of locationPaths) {
    const rest = p.path.replace(/^\/schools\//, '');
    const seg = rest.split('/');
    let ok = false;
    if (rest.startsWith('boarding/')) ok = true;
    else if (rest.startsWith('region/')) ok = seg.length <= 3; // region/ or region/{r}/{d}
    else if (seg[0] && SCHOOL_TYPES.some((t) => schoolTypeSlug(t) === seg[0])) ok = seg.length === 2;
    if (ok) swPaths.push(entry(`/sw${p.path}`, p.lastModified, 'weekly', 0.55));
  }

  return [
    ...staticPages.map((path) => entry(path, STATIC_LASTMOD, 'weekly', path === '/' ? 1 : 0.8)),
    ...TOOLS.map((slug) => entry(`/tools/${slug}`, STATIC_LASTMOD, 'monthly', 0.6)),
    ...blogPosts.map((post) => entry(`/blog/${post.slug}`, new Date(post.date), 'monthly', 0.7)),
    ...articles.map((a) => entry(`/learn/${a.slug}`, a.updatedAt, 'weekly', 0.7)),
    ...[...paperPaths].map((path) => entry(path, paperLastmod, 'monthly', 0.7)),
    // Every resource (note, book, book_analysis) is served by /notes/[id] —
    // /books/{id} and /books-analysis/{id} do not exist and used to 404.
    ...resources.map((r) => entry(`/notes/${r.id}`, r.updatedAt, 'monthly', 0.6)),
    ...SCHOOL_TYPES.map((t) => entry(`/schools/${schoolTypeSlug(t)}`, STATIC_LASTMOD, 'monthly', 0.6)),
    ...SCHOOL_TYPES.map((t) => entry(`/sw/schools/${schoolTypeSlug(t)}`, STATIC_LASTMOD, 'monthly', 0.5)),
    entry('/sw/schools', STATIC_LASTMOD, 'weekly', 0.6),
    entry('/sw/schools/region', STATIC_LASTMOD, 'weekly', 0.6),
    ...swPaths,
    entry('/schools/for-schools', STATIC_LASTMOD, 'monthly', 0.5),
    // Sitemap index carries the full school set in chunks. Keep this legacy
    // file small so a single response never renders 100k+ URLs.
    ...schools.slice(0, 10000).map((s) => entry(`/schools/school/${s.slug}`, s.updatedAt, 'monthly', 0.6)),
    ...locationPaths.map((p) => entry(p.path, p.lastModified, 'weekly', 0.65)),
    ...perSchoolResultPages,
    ...[...regionResultPaths].map((path) => entry(path, STATIC_LASTMOD, 'weekly', 0.65)),
    ...resultYears.flatMap((y) => {
      const rows = [entry(`/schools/results/${y.year}`, STATIC_LASTMOD, 'daily', 0.75)];
      if (y.csee > 0) rows.push(entry(`/schools/results/${y.year}/csee`, STATIC_LASTMOD, 'daily', 0.75));
      if (y.acsee > 0) rows.push(entry(`/schools/results/${y.year}/acsee`, STATIC_LASTMOD, 'daily', 0.75));
      return rows;
    }),
    ...jobs.map((j) => entry(`/jobs/${j.slug}`, j.postedAt, 'monthly', 0.5)),
    ...cvEntries,
  ];
}
