import type { MetadataRoute } from 'next';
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

  const [locationPaths, resultYears] = await Promise.all([
    getLocationPaths().catch(() => []),
    getResultYears().catch(() => []),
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
    entry('/schools/country', STATIC_LASTMOD, 'weekly', 0.6),
    ...countryRows.map((r) => entry(`/schools/country/${slugify(r.country)}`, r._max.updatedAt ?? STATIC_LASTMOD, 'weekly', 0.65)),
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
  ];
}
