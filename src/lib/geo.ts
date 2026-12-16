import { prisma } from '@/lib/prisma';
import { slugify } from '@/lib/slug';
import { SCHOOL_TYPES, schoolTypeSlug, typeFromSlug } from '@/lib/schools';

export { typeFromSlug };

/** Max card rows returned per page (keeps DB reads small). */
export const LOCATION_PAGE_SIZE = 24;

/** Hard cap on rows scanned when ranking "best" pages in memory. */
const BEST_SCAN_CAP = 400;

/** Card fields rendered by the location listing component. */
const LOCATION_CARD_FIELDS = {
  slug: true,
  name: true,
  type: true,
  region: true,
  district: true,
  logoUrl: true,
  coverUrl: true,
  feePrimary: true,
  ratingAvg: true,
  ratingCount: true,
  verified: true,
  featured: true,
  nectaResults: true,
} as const;

export type LocationSchool = {
  slug: string;
  name: string;
  type: string;
  region: string;
  district: string | null;
  logoUrl: string | null;
  coverUrl: string | null;
  feePrimary: string | null;
  ratingAvg: number;
  ratingCount: number;
  verified: boolean;
  featured: boolean;
  nectaResults: string | null;
};

export type BestSchool = LocationSchool & { reason: string };

export type RegionWithCount = { region: string; slug: string; count: number };

/* ──────────────────────────────────────────────────────────────────────────
 * Slug helpers
 * ────────────────────────────────────────────────────────────────────────── */

/** Canonical region name → URL slug, e.g. "Dar es Salaam" → "dar-es-salaam". */
export function regionToSlug(region: string): string {
  return slugify(region);
}

/** Canonical district name → URL slug, e.g. "Kinondoni" → "kinondoni". */
export function districtToSlug(district: string): string {
  return slugify(district);
}

/** Resolve a district slug within a region to the canonical spelling, or null. */
export async function districtFromSlug(region: string, slug: string): Promise<string | null> {
  const wanted = (slug || '').trim().toLowerCase();
  if (!wanted) return null;
  const rows = await prisma.school
    .findMany({ where: { published: true, region }, select: { district: true }, distinct: ['district'] })
    .catch(() => [] as { district: string | null }[]);
  return rows.find((r) => r.district && districtToSlug(r.district) === wanted)?.district ?? null;
}

/** Districts (with school counts) inside one region, biggest first. */
export async function listDistrictsInRegion(region: string): Promise<{ district: string; slug: string; count: number }[]> {
  const rows = (await prisma.school
    .groupBy({
      by: ['district'],
      where: { published: true, region, district: { not: null } },
      _count: { _all: true },
    })
    .catch(() => [])) as { district: string | null; _count: { _all: number } }[];
  return rows
    .filter((r): r is { district: string; _count: { _all: number } } => !!r.district)
    .map((r) => ({ district: r.district, slug: districtToSlug(r.district), count: r._count._all }))
    .sort((a, b) => b.count - a.count || a.district.localeCompare(b.district));
}

/** Resolve a region slug to the canonical database spelling, or null. */
export async function regionFromSlug(slug: string): Promise<string | null> {
  const wanted = (slug || '').trim().toLowerCase();
  if (!wanted) return null;
  const rows = await prisma.school
    .findMany({ where: { published: true }, select: { region: true }, distinct: ['region'] })
    .catch(() => [] as { region: string }[]);
  return rows.find((r) => regionToSlug(r.region) === wanted)?.region ?? null;
}

/**
 * Parse the `?page=` query value for a location page into a positive integer.
 * Anything missing, zero, negative or non-numeric becomes page 1.
 */
export function parseLocationPage(raw: string | number | null | undefined): number {
  const n = Math.floor(Number(raw));
  return Number.isFinite(n) && n > 0 ? n : 1;
}

/** Human label used in "Best …" headings, e.g. "Nursery & Primary" → "primary". */
export function bestTypeLabel(type: string): string {
  if (type === 'Nursery & Primary') return 'primary';
  if (type === 'Secondary') return 'secondary';
  return type.toLowerCase();
}

/* ──────────────────────────────────────────────────────────────────────────
 * Region aggregates
 * ────────────────────────────────────────────────────────────────────────── */

/** Every region with at least one published school, plus its school count. */
export async function listRegionsWithCounts(): Promise<RegionWithCount[]> {
  const rows = await prisma.school
    .groupBy({ by: ['region'], where: { published: true }, _count: { _all: true } })
    .catch(() => [] as { region: string; _count: { _all: number } }[]);
  return rows
    .map((r) => ({ region: r.region, slug: regionToSlug(r.region), count: r._count._all }))
    .sort((a, b) => a.region.localeCompare(b.region));
}

/** Every school type with its published school count, biggest first. */
export async function listTypesWithCounts(): Promise<{ type: string; count: number }[]> {
  const rows = (await prisma.school
    .groupBy({ by: ['type'], where: { published: true }, _count: { _all: true } })
    .catch(() => [])) as { type: string; _count: { _all: number } }[];
  return rows
    .map((r) => ({ type: r.type, count: r._count._all }))
    .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type));
}

export type RegionSummary = {
  region: string;
  total: number;
  boarding: number;
  types: { type: string; count: number }[];
};

/**
 * Published counts for one canonical region, split by type and boarding status.
 * Pass `type` to narrow every count to a single school type.
 */
export async function getRegionSummary(region: string, type?: string): Promise<RegionSummary> {
  const base: Record<string, unknown> = { published: true, region };
  if (type) base.type = type;
  const [byType, total, boarding] = await Promise.all([
    prisma.school
      .groupBy({ by: ['type'], where: base, _count: { _all: true } })
      .catch(() => [] as { type: string; _count: { _all: number } }[]),
    prisma.school.count({ where: base }).catch(() => 0),
    prisma.school
      .count({ where: { ...base, features: { contains: 'Boarding' } } })
      .catch(() => 0),
  ]);
  return {
    region,
    total,
    boarding,
    types: byType
      .map((t) => ({ type: t.type, count: t._count._all }))
      .sort((a, b) => b.count - a.count || a.type.localeCompare(b.type)),
  };
}

/** Other regions with counts, for internal links. Sorted by size, biggest first. */
export async function getNearbyRegions(region: string, limit = 6): Promise<RegionWithCount[]> {
  const all = await listRegionsWithCounts();
  return all
    .filter((r) => r.region !== region)
    .sort((a, b) => b.count - a.count || a.region.localeCompare(b.region))
    .slice(0, Math.max(0, limit));
}

/* ──────────────────────────────────────────────────────────────────────────
 * NECTA parsing (real data only — tolerant of missing or bad JSON)
 * ────────────────────────────────────────────────────────────────────────── */

type LatestNecta = { year: number; type: string; gpa: number; label: string | null };

/** Parse the latest usable GPA from a school's nectaResults JSON blob. */
export function latestNectaGpa(raw: string | null): LatestNecta | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== 'object') return null;

  let best: LatestNecta | null = null;
  for (const value of Object.values(parsed as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const exam = value as Record<string, unknown>;
    const year = Number(exam.year) || 0;
    const gpa = Number.parseFloat(String(exam.gpa));
    if (!Number.isFinite(gpa)) continue;
    const candidate: LatestNecta = {
      year,
      type: String(exam.type || '').toLowerCase() || 'necta',
      gpa,
      label: exam.gpaLabel ? String(exam.gpaLabel) : null,
    };
    if (!best || candidate.year > best.year || (candidate.year === best.year && candidate.gpa < best.gpa)) {
      best = candidate;
    }
  }
  return best;
}

/** "B (VERY GOOD)" → "B — Very good". Returns '' when there is nothing to show. */
export function formatGpaLabel(label: string | null): string {
  if (!label) return '';
  const inside = label.match(/\(([^)]+)\)/);
  const letter = (label.match(/^([A-F])/i)?.[1] || '').toUpperCase();
  const descRaw = (inside ? inside[1] : label.replace(/^[A-F]\s*/i, '')).trim();
  if (!descRaw) return '';
  const desc = descRaw.charAt(0).toUpperCase() + descRaw.slice(1).toLowerCase();
  return letter ? `${letter} — ${desc}` : desc;
}

/** Build the honest one-line "reason" shown on best-school cards. */
function buildReason(school: { ratingAvg: number; ratingCount: number; nectaResults: string | null }): string {
  const parts: string[] = [];
  if (school.ratingCount > 0) {
    const reviews = school.ratingCount === 1 ? 'parent review' : 'parent reviews';
    parts.push(`Rated ${school.ratingAvg.toFixed(1)} from ${school.ratingCount} ${reviews}`);
  }
  const necta = latestNectaGpa(school.nectaResults);
  if (necta) {
    const label = formatGpaLabel(necta.label);
    parts.push(
      `${necta.type.toUpperCase()} ${necta.year} GPA ${necta.gpa.toFixed(2)}${label ? ` (${label})` : ''}`,
    );
  }
  return parts.join(' · ') || 'Listed in the directory';
}

/* ──────────────────────────────────────────────────────────────────────────
 * Listing queries
 * ────────────────────────────────────────────────────────────────────────── */

/**
 * Published schools for a region (canonical name or slug), optionally narrowed
 * by school type and/or boarding. Paginated and ordered by rating then name.
 */
export async function getLocationSchools({
  region,
  district,
  type,
  boarding,
  page,
  perPage = LOCATION_PAGE_SIZE,
}: {
  region: string;
  district?: string;
  type?: string;
  boarding?: boolean;
  page?: number;
  perPage?: number;
}): Promise<{ items: LocationSchool[]; total: number; page: number; totalPages: number }> {
  const canonical = (await regionFromSlug(regionToSlug(region))) ?? region;
  const size = Math.min(Math.max(1, perPage), LOCATION_PAGE_SIZE);
  const current = parseLocationPage(page);

  const where: Record<string, unknown> = { published: true, region: canonical };
  if (district) where.district = district;
  if (type) where.type = type;
  if (boarding) where.features = { contains: 'Boarding' };

  const [total, items] = await Promise.all([
    prisma.school.count({ where }).catch(() => 0),
    prisma.school
      .findMany({
        where,
        select: LOCATION_CARD_FIELDS,
        orderBy: [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }, { name: 'asc' }],
        skip: (current - 1) * size,
        take: size,
      })
      .catch(() => [] as LocationSchool[]),
  ]);

  return {
    items,
    total,
    page: current,
    totalPages: Math.max(1, Math.ceil(total / size)),
  };
}

/**
 * Best schools in a region, ranked only from published parent ratings and NECTA
 * results. No paid placement, no invented scores.
 */
export async function getBestSchools({
  region,
  type,
  limit = LOCATION_PAGE_SIZE,
}: {
  region: string;
  type?: string;
  limit?: number;
}): Promise<{ items: BestSchool[]; total: number }> {
  const canonical = (await regionFromSlug(regionToSlug(region))) ?? region;
  const where: Record<string, unknown> = {
    published: true,
    region: canonical,
    OR: [{ ratingCount: { gt: 0 } }, { nectaResults: { not: null } }],
  };
  if (type) where.type = type;

  const rows = await prisma.school
    .findMany({
      where,
      select: LOCATION_CARD_FIELDS,
      take: BEST_SCAN_CAP,
    })
    .catch(() => [] as LocationSchool[]);

  const ranked = rows
    .filter((r) => r.ratingCount > 0 || !!latestNectaGpa(r.nectaResults))
    .map((row) => ({ ...row, reason: buildReason(row), _gpa: latestNectaGpa(row.nectaResults)?.gpa ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => {
      if (b.ratingAvg !== a.ratingAvg) return b.ratingAvg - a.ratingAvg;
      if (b.ratingCount !== a.ratingCount) return b.ratingCount - a.ratingCount;
      if (a._gpa !== b._gpa) return a._gpa - b._gpa;
      return a.name.localeCompare(b.name);
    })
    .map(({ _gpa, ...rest }) => rest);

  return { items: ranked.slice(0, Math.min(Math.max(1, limit), BEST_SCAN_CAP)), total: ranked.length };
}

/* ──────────────────────────────────────────────────────────────────────────
 * Location navigation chips + sitemap paths
 * ────────────────────────────────────────────────────────────────────────── */

export type LocationChip = { label: string; href: string };

/** Filter chips linking to sibling pages for the same region. */
export function locationNavChips({
  region,
  types,
  boarding,
}: {
  region: string;
  types: { type: string; count: number }[];
  boarding?: boolean;
}): LocationChip[] {
  const rs = regionToSlug(region);
  const chips: LocationChip[] = [{ label: 'All schools', href: `/schools/region/${rs}` }];
  for (const t of types) {
    if (t.count <= 0) continue;
    chips.push({ label: t.type, href: `/schools/${schoolTypeSlug(t.type)}/${rs}` });
  }
  if (boarding) chips.push({ label: 'Boarding', href: `/schools/boarding/${rs}` });
  for (const t of types) {
    if (t.count <= 0) continue;
    chips.push({ label: `Best ${bestTypeLabel(t.type)}`, href: `/schools/best/${schoolTypeSlug(t.type)}/${rs}` });
  }
  return chips;
}

export type LocationPath = { path: string; lastModified: Date };

type GroupedRow = { _count: { _all: number }; _max: { updatedAt: Date | null } };

/** Extract only type values that are part of the public directory taxonomy. */
function isKnownType(type: string): boolean {
  return SCHOOL_TYPES.includes(type as (typeof SCHOOL_TYPES)[number]);
}

/**
 * Every programmatic location URL that currently has at least one published
 * school, with a real lastmod derived from the newest matching row.
 */
export async function getLocationPaths(): Promise<LocationPath[]> {
  const [regionRows, typeRegionRows, boardingRows, bestRows, districtRows] = await Promise.all([
    prisma.school
      .groupBy({ by: ['region'], where: { published: true }, _count: { _all: true }, _max: { updatedAt: true } })
      .catch(() => [] as (GroupedRow & { region: string })[]),
    prisma.school
      .groupBy({ by: ['type', 'region'], where: { published: true }, _count: { _all: true }, _max: { updatedAt: true } })
      .catch(() => [] as (GroupedRow & { type: string; region: string })[]),
    prisma.school
      .groupBy({
        by: ['region'],
        where: { published: true, features: { contains: 'Boarding' } },
        _count: { _all: true },
        _max: { updatedAt: true },
      })
      .catch(() => [] as (GroupedRow & { region: string })[]),
    prisma.school
      .groupBy({
        by: ['type', 'region'],
        where: {
          published: true,
          OR: [{ ratingCount: { gt: 0 } }, { nectaResults: { not: null } }],
        },
        _count: { _all: true },
        _max: { updatedAt: true },
      })
      .catch(() => [] as (GroupedRow & { type: string; region: string })[]),
    prisma.school
      .groupBy({
        by: ['region', 'district'],
        where: { published: true, district: { not: null } },
        _count: { _all: true },
        _max: { updatedAt: true },
      })
      .catch(() => [] as (GroupedRow & { region: string; district: string | null })[]),
  ]);
  const now = new Date();
  const stamp = (d: Date | null) => d ?? now;
  const paths: LocationPath[] = [];

  for (const r of regionRows) {
    paths.push({ path: `/schools/region/${regionToSlug(r.region)}`, lastModified: stamp(r._max.updatedAt) });
  }
  for (const r of typeRegionRows) {
    if (!isKnownType(r.type)) continue;
    paths.push({
      path: `/schools/${schoolTypeSlug(r.type)}/${regionToSlug(r.region)}`,
      lastModified: stamp(r._max.updatedAt),
    });
  }
  for (const r of boardingRows) {
    paths.push({ path: `/schools/boarding/${regionToSlug(r.region)}`, lastModified: stamp(r._max.updatedAt) });
  }
  for (const r of bestRows) {
    if (!isKnownType(r.type)) continue;
    paths.push({
      path: `/schools/best/${schoolTypeSlug(r.type)}/${regionToSlug(r.region)}`,
      lastModified: stamp(r._max.updatedAt),
    });
  }
  for (const r of districtRows) {
    if (!r.district) continue;
    paths.push({
      path: `/schools/region/${regionToSlug(r.region)}/${districtToSlug(r.district)}`,
      lastModified: stamp(r._max.updatedAt),
    });
  }

  return paths;
}
