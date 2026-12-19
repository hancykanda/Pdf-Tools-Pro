/**
 * generateStaticParams helpers for dynamic public routes.
 * Pre-renders the top N entries so they are served as static HTML by the
 * crawler instead of on-demand (dynamic) rendering.
 */
import { prisma } from '@/lib/prisma';
import { paperSlug, slugify } from '@/lib/slug';

export async function fetchPaperStaticParams(limit = 1000) {
  const rows = await prisma.pastPaper.findMany({
    where: { title: { not: '' } },
    select: { level: true, subject: true, year: true, title: true },
    orderBy: [{ year: 'desc' }, { title: 'asc' }],
    take: limit,
  }).catch(() => []);
  const seen = new Set<string>();
  const params: { level: string; subject: string; paper: string }[] = [];
  for (const r of rows) {
    const level = slugify(r.level);
    const subject = slugify(r.subject);
    const paper = paperSlug(r.year, r.title);
    const key = `${level}/${subject}/${paper}`;
    if (seen.has(key)) continue;
    seen.add(key);
    params.push({ level, subject, paper });
  }
  return params;
}

export async function fetchResourceStaticParams(limit = 1000) {
  const rows = await prisma.resource.findMany({
    where: { published: true },
    select: { id: true },
    orderBy: [{ downloadCount: 'desc' }, { createdAt: 'desc' }],
    take: limit,
  }).catch(() => []);
  return rows.map((r) => ({ id: r.id }));
}

export async function fetchSchoolStaticParams(limit = 1000) {
  const rows = await prisma.school.findMany({
    select: { slug: true },
    take: limit,
  }).catch(() => []);
  return rows.map((r) => ({ slug: r.slug }));
}
