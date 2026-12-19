/**
 * Daily past-paper download quotas.
 *
 * - Guests: 5 downloads / day (tracked by an httpOnly cookie).
 * - Signed-in users with no active paid plan: 10 downloads / day.
 * - Signed-in subscribers: the limit configured on their plan
 *   (`Plan.dailyPastPaperDownloads`, 0 means the 10/day default).
 *
 * Counts are stored in `PastPaperDownload` keyed by subject + UTC day, with an
 * atomic increment so concurrent downloads cannot exceed the limit.
 */
import { cookies } from 'next/headers';
import { randomUUID } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { getCurrentUser, type AppUser } from '@/lib/auth';

export const GUEST_DAILY_LIMIT = 5;
export const USER_DAILY_LIMIT = 10;
export const GUEST_COOKIE = 'zp_guest_id';

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

/** Resolve a stable guest identifier from a cookie, creating it on demand. */
export async function getGuestId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(GUEST_COOKIE)?.value;
  if (existing && /^[a-zA-Z0-9_-]{16,64}$/.test(existing)) return `guest:${existing}`;
  const token = randomUUID().replace(/-/g, '');
  jar.set(GUEST_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
  });
  return `guest:${token}`;
}

/** Look up the daily allowance for the given user (or guest). */
export async function getDailyLimit(user: AppUser | null): Promise<number> {
  if (!user) return GUEST_DAILY_LIMIT;
  if (user.role === 'ADMIN') return Number.MAX_SAFE_INTEGER;

  const subscription = await prisma.subscription.findFirst({
    where: { userId: user.id, status: { in: ['ACTIVE', 'TRIALING'] } },
    orderBy: { createdAt: 'desc' },
    include: { plan: true },
  });
  const configured = subscription?.plan.dailyPastPaperDownloads ?? 0;
  return configured > 0 ? configured : USER_DAILY_LIMIT;
}

export type QuotaInfo = {
  limit: number;
  used: number;
  remaining: number;
  isGuest: boolean;
  /** True when a download slot was successfully consumed. */
  allowed: boolean;
};

/** Read the current quota without changing anything. */
export async function getQuota(): Promise<QuotaInfo> {
  const user = await getCurrentUser();
  const subjectId = user ? user.id : await getGuestId();
  const limit = await getDailyLimit(user);
  const row = await prisma.pastPaperDownload.findUnique({
    where: { subjectId_day: { subjectId, day: today() } },
  });
  const used = row?.count ?? 0;
  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    isGuest: !user,
    allowed: false,
  };
}

/**
 * Atomically consume one download. `allowed` is false when the quota is exhausted.
 * The unique (subjectId, day) key plus `updateMany` guard makes this safe under
 * concurrent requests.
 */
export async function consumeDownload(): Promise<QuotaInfo> {
  const user = await getCurrentUser();
  const subjectId = user ? user.id : await getGuestId();
  const limit = await getDailyLimit(user);
  const day = today();

  await prisma.pastPaperDownload.upsert({
    where: { subjectId_day: { subjectId, day } },
    create: { subjectId, day, count: 0 },
    update: {},
  });

  // Only increment while strictly below the limit.
  const updated = await prisma.pastPaperDownload.updateMany({
    where: { subjectId, day, count: { lt: limit } },
    data: { count: { increment: 1 } },
  });
  if (updated.count === 0) {
    const row = await prisma.pastPaperDownload.findUnique({
      where: { subjectId_day: { subjectId, day } },
    });
    return { limit, used: row?.count ?? 0, remaining: 0, isGuest: !user, allowed: false };
  }

  const row = await prisma.pastPaperDownload.findUnique({
    where: { subjectId_day: { subjectId, day } },
  });
  const used = row?.count ?? 0;
  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
    isGuest: !user,
    allowed: true,
  };
}
