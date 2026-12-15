import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';

/** School types shown in the directory filters and category pages. */
export const SCHOOL_TYPES = [
  'Nursery & Primary',
  'Secondary',
  'Vocational',
  'University',
  'International',
  'Boarding',
  'Religious',
] as const;

export type SchoolType = (typeof SCHOOL_TYPES)[number];

export function schoolTypeSlug(type: string): string {
  return slugify(type);
}

export function typeFromSlug(slug: string): SchoolType | null {
  return SCHOOL_TYPES.find((t) => schoolTypeSlug(t) === slug) ?? null;
}

const CARD_FIELDS = {
  id: true, slug: true, name: true, type: true, region: true, district: true,
  logoUrl: true, coverUrl: true, description: true, foundedYear: true, featured: true, verified: true, sponsoredUntil: true,
  ratingAvg: true, ratingCount: true,
} as const;

export async function getFeaturedSchools(limit = 6) {
  return prisma.school.findMany({
    where: { published: true, featured: true },
    select: CARD_FIELDS,
    orderBy: { name: 'asc' },
    take: limit,
  }).catch(() => []);
}

export async function getSchools(
  filters: { type?: string; region?: string; q?: string; page?: number; sort?: string },
  pageSize = 12,
) {
  const where: Record<string, unknown> = { published: true };
  if (filters.type) where.type = filters.type;
  if (filters.region) where.region = filters.region;
  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q } },
      { region: { contains: filters.q } },
      { district: { contains: filters.q } },
    ];
  }
  const page = Math.max(1, Number(filters.page) || 1);
  const orderBy =
    filters.sort === 'rating'
      ? [{ ratingCount: 'desc' as const }, { ratingAvg: 'desc' as const }, { name: 'asc' as const }]
      : filters.sort === 'newest'
        ? [{ createdAt: 'desc' as const }]
        : [{ featured: 'desc' as const }, { name: 'asc' as const }];
  const [total, items] = await Promise.all([
    prisma.school.count({ where }).catch(() => 0),
    prisma.school.findMany({
      where,
      select: CARD_FIELDS,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }).catch(() => []),
  ]);
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getSchoolBySlug(slug: string) {
  return prisma.school.findFirst({ where: { slug, published: true } }).catch(() => null);
}

export async function getRegions() {
  const rows = await prisma.$queryRaw<{ region: string }[]>`
    SELECT DISTINCT region FROM School WHERE published = true ORDER BY region
  `;
  return rows.map((r) => r.region);
}

export async function getTopRatedSchools(limit = 6) {
  return prisma.school.findMany({
    where: { published: true, ratingCount: { gt: 0 } },
    select: CARD_FIELDS,
    orderBy: [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }],
    take: limit,
  }).catch(() => []);
}

export async function getRecentSchools(limit = 6) {
  return prisma.school.findMany({
    where: { published: true },
    select: CARD_FIELDS,
    orderBy: { createdAt: 'desc' },
    take: limit,
  }).catch(() => []);
}

export async function getCountsByType() {
  const rows = await prisma.school.groupBy({ by: ['type'], where: { published: true }, _count: { _all: true } }).catch(() => []);
  return new Map(rows.map((r) => [r.type, r._count._all]));
}
