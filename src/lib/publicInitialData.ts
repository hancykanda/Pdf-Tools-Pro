/**
 * Server-side initial data for the public browser components.
 *
 * These helpers let server pages (RSC) fetch the first slice of data and
 * pass it to the client components as `initialData`, so crawlers see real
 * content (paper/resource titles, links) instead of empty shells.
 */
import { prisma } from '@/lib/prisma';

export type PastPaperItem = {
  id: string;
  level: string;
  subject: string;
  year: number;
  title: string;
  paperFileName: string;
  paperSize: number;
  markingSchemeFileName: string | null;
  markingSchemeSize: number | null;
  downloadCount: number;
};

export type PastPapersInitial = {
  options: { levels: string[]; subjects: string[]; years: number[] };
  level?: string;
  subject?: string;
  items: PastPaperItem[];
  ready: boolean;
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

const PAGE_SIZE = 15;

/** Distinct levels, subjects, years (mirrors /api/public/past-papers options). */
export async function fetchPastPaperOptions(): Promise<{
  levels: string[];
  subjects: string[];
  years: number[];
}> {
  const levelRows = await prisma.pastPaper.findMany({
    select: { level: true },
    distinct: ['level'],
    orderBy: { level: 'asc' },
  }).catch(() => []);
  const subjectRows = await prisma.pastPaper.findMany({
    select: { subject: true },
    distinct: ['subject'],
    orderBy: { subject: 'asc' },
  }).catch(() => []);
  const yearRows = await prisma.pastPaper.findMany({
    select: { year: true },
    distinct: ['year'],
    orderBy: { year: 'desc' },
  }).catch(() => []);
  return {
    levels: levelRows.map((r) => r.level),
    subjects: subjectRows.map((r) => r.subject),
    years: yearRows.map((r) => r.year),
  };
}

/** Initial past-paper data: options plus the first level+subject papers. */
export async function fetchPastPapersInitialData(): Promise<PastPapersInitial> {
  const options = await fetchPastPaperOptions();
  if (options.levels.length === 0) {
    return { options, items: [], ready: false, page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 };
  }
  const level = options.levels[0];
  const subjectRows = await prisma.pastPaper.findMany({
    where: { level },
    select: { subject: true },
    distinct: ['subject'],
    orderBy: { subject: 'asc' },
  }).catch(() => []);
  if (subjectRows.length === 0) {
    return { options, items: [], ready: false, page: 1, pageSize: PAGE_SIZE, total: 0, totalPages: 1 };
  }
  const subject = subjectRows[0].subject;

  const total = await prisma.pastPaper.count({ where: { level, subject } }).catch(() => 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const items: PastPaperItem[] = await prisma.pastPaper.findMany({
    where: { level, subject },
    select: {
      id: true, level: true, subject: true, year: true, title: true,
      paperFileName: true, paperSize: true,
      markingSchemeFileName: true, markingSchemeSize: true,
      downloadCount: true,
    },
    orderBy: [{ year: 'desc' }, { title: 'asc' }],
    skip: 0,
    take: PAGE_SIZE,
  }).catch(() => []);
  return {
    options,
    items,
    ready: true,
    level,
    subject,
    page: 1,
    pageSize: PAGE_SIZE,
    total,
    totalPages,
  };
}

export type ResourceItem = {
  id: string;
  title: string;
  category: string;
  level: string;
  subject: string;
  medium: string;
  fileName: string;
  fileSize: number;
  downloadCount: number;
  createdAt: string;
  hasText: boolean;
  isExternal: boolean;
};

export type ResourcesInitial = {
  options: { categories: string[]; levels: string[]; subjects: string[]; mediums: string[] };
  items: ResourceItem[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: number;
};

/** Initial resources data: options plus the first page for the given (or first) category. */
export async function fetchResourcesInitialData(defaultCategory?: string): Promise<ResourcesInitial> {
  const rows = await prisma.resource.findMany({
    where: { published: true },
    select: { category: true, level: true, subject: true, medium: true },
  }).catch(() => []);
  const categories = Array.from(new Set(rows.map((r) => r.category))).sort();
  const levels = Array.from(new Set(rows.map((r) => r.level))).sort();
  const subjects = Array.from(new Set(rows.map((r) => r.subject))).sort();
  const mediums = Array.from(new Set(rows.map((r) => r.medium))).sort();

  const category = defaultCategory ?? categories[0];
  const where: Record<string, unknown> = { published: true };
  if (category) where.category = category;

  const total = await prisma.resource.count({ where }).catch(() => 0);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const rowsPage = await prisma.resource.findMany({
    where,
    orderBy: [{ level: 'asc' }, { subject: 'asc' }, { title: 'asc' }],
    skip: 0,
    take: PAGE_SIZE,
    select: {
      id: true, title: true, category: true, level: true, subject: true,
      medium: true, fileName: true, fileSize: true, downloadCount: true,
      createdAt: true, textContent: true, fileUrl: true,
    },
  }).catch(() => []);
  const mapped: ResourceItem[] = rowsPage.map((item) => ({
    id: item.id,
    title: item.title,
    category: item.category,
    level: item.level,
    subject: item.subject,
    medium: item.medium,
    fileName: item.fileName,
    fileSize: item.fileSize,
    downloadCount: item.downloadCount,
    createdAt: item.createdAt ? item.createdAt.toISOString() : '',
    hasText: Boolean(item.textContent && item.textContent.length > 200),
    isExternal: item.fileUrl.startsWith('http'),
  }));
  return { options: { categories, levels, subjects, mediums }, items: mapped, total, page: 1, totalPages, pageSize: PAGE_SIZE };
}
