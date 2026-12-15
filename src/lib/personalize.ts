import { prisma } from '@/lib/prisma';

export const VIEWED_COOKIE = 'zv_viewed';

const CARD = {
  slug: true, name: true, type: true, region: true, district: true,
  logoUrl: true, coverUrl: true, ratingAvg: true, ratingCount: true, verified: true,
  feePrimary: true,
} as const;

/**
 * Recommendations built from the schools the visitor saved or recently viewed.
 * Deterministic and explainable: same level/region first, then strong profiles.
 */
export async function getRecommendations({
  viewed,
  saved,
  limit = 4,
}: {
  viewed: string[];
  saved: string[];
  limit?: number;
}) {
  const exclude = [...new Set([...viewed, ...saved])].slice(0, 24);
  if (exclude.length === 0) return { items: [], basedOn: null as null | { name: string; reason: string } };

  const seeds = await prisma.school
    .findMany({
      where: { slug: { in: saveOrder(exclude).slice(0, 6) }, published: true },
      select: { name: true, slug: true, region: true, type: true },
    })
    .catch(() => []);
  if (seeds.length === 0) return { items: [], basedOn: null };

  // Prefer the most recently saved school, then the most recently viewed.
  const ordered = saveOrder(exclude)
    .map((slug) => seeds.find((s) => s.slug === slug))
    .filter((s): s is NonNullable<typeof s> => !!s);
  const seed = ordered[0];

  const items = await prisma.school
    .findMany({
      where: {
        published: true,
        slug: { notIn: exclude },
        OR: [{ region: seed.region }, { type: seed.type }],
      },
      orderBy: [{ verified: 'desc' }, { ratingCount: 'desc' }, { ratingAvg: 'desc' }, { name: 'asc' }],
      take: limit,
      select: CARD,
    })
    .catch(() => []);

  return {
    items,
    basedOn: { name: seed.name, reason: `Same ${seed.region} region or ${seed.type} level` },
  };
}

function saveOrder(slugs: string[]): string[] {
  return [...slugs].reverse();
}

/** Read the viewed-schools cookie value into a de-duplicated slug list. */
export function parseViewed(value: string | undefined | null): string[] {
  if (!value) return [];
  return [...new Set(value.split(',').map((s) => s.trim()).filter(Boolean))].slice(0, 24);
}