import { randomBytes } from 'node:crypto';
import { cookies } from 'next/headers';
import { prisma } from '@/lib/prisma';

export const SHORTLIST_COOKIE = 'zv_shortlist';
export const SHORTLIST_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export function newShortlistToken(): string {
  return randomBytes(9).toString('base64url');
}

/** Read the shortlist token from cookies (server components + route handlers). */
export async function readShortlistToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(SHORTLIST_COOKIE)?.value ?? null;
}

export type ShortlistSchool = {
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
};

/** Get the current request's shortlist with its schools, without creating one. */
export async function getCurrentShortlist(): Promise<{
  token: string;
  items: ShortlistSchool[];
  createdAt: Date;
} | null> {
  const token = await readShortlistToken();
  if (!token) return null;
  const list = await prisma.shortlist
    .findUnique({
      where: { token },
      select: {
        token: true,
        createdAt: true,
        items: {
          orderBy: { createdAt: 'desc' },
          select: {
            school: {
              select: {
                slug: true, name: true, type: true, region: true, district: true,
                logoUrl: true, coverUrl: true, feePrimary: true, ratingAvg: true,
                ratingCount: true, verified: true,
              },
            },
          },
        },
      },
    })
    .catch(() => null);
  if (!list) return null;
  return { token: list.token, createdAt: list.createdAt, items: list.items.map((i) => i.school) };
}

/** Slugs saved in the current request's shortlist (empty when there is none). */
export async function getShortlistSlugs(): Promise<string[]> {
  const list = await getCurrentShortlist();
  return list?.items.map((s) => s.slug) ?? [];
}

/** Get an existing shortlist by token (public share view). */
export async function getShortlistByToken(token: string) {
  const list = await prisma.shortlist
    .findUnique({
      where: { token },
      select: {
        token: true,
        name: true,
        createdAt: true,
        items: {
          orderBy: { createdAt: 'desc' },
          select: {
            school: {
              select: {
                slug: true, name: true, type: true, region: true, district: true,
                logoUrl: true, coverUrl: true, feePrimary: true, ratingAvg: true,
                ratingCount: true, verified: true,
              },
            },
          },
        },
      },
    })
    .catch(() => null);
  if (!list) return null;
  return {
    token: list.token,
    name: list.name,
    createdAt: list.createdAt,
    items: list.items.map((i) => i.school),
  };
}