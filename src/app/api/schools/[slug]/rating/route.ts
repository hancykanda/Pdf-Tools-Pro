import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { randomUUID } from 'crypto';
import { prisma } from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { clientIp, rateLimitN } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

const COOKIE = 'zv_device';
const MAX_COMMENT = 1000;

async function aggregate(schoolId: string) {
  const rows = await prisma.schoolRating.findMany({ where: { schoolId }, select: { score: true } });
  const count = rows.length;
  const sum = rows.reduce((a, r) => a + r.score, 0);
  const average = count ? Math.round((sum / count) * 10) / 10 : 0;
  const distribution = [0, 0, 0, 0, 0];
  for (const r of rows) if (r.score >= 1 && r.score <= 5) distribution[r.score - 1]++;
  return { average, count, distribution };
}

/** Public: current aggregate + recent written reviews. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const school = await prisma.school.findFirst({ where: { slug }, select: { id: true } });
  if (!school) return NextResponse.json({ error: 'School not found' }, { status: 404 });

  const agg = await aggregate(school.id);
  const reviews = await prisma.schoolRating.findMany({
    where: { schoolId: school.id, comment: { not: null } },
    orderBy: { createdAt: 'desc' },
    take: 20,
    select: { id: true, score: true, comment: true, ownerReply: true, createdAt: true, user: { select: { name: true } } },
  });

  return NextResponse.json({
    ...agg,
    reviews: reviews.map((r) => ({
      id: r.id,
      score: r.score,
      comment: r.comment,
      ownerReply: r.ownerReply,
      createdAt: r.createdAt,
      author: r.user?.name?.split(' ')[0] || 'Parent',
    })),
  });
}

/** Authenticated user or anonymous device may submit one rating per school. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const school = await prisma.school.findFirst({ where: { slug }, select: { id: true } });
  if (!school) return NextResponse.json({ error: 'School not found' }, { status: 404 });

  let body: { score?: unknown; comment?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const score = Number(body.score);
  if (!Number.isInteger(score) || score < 1 || score > 5) {
    return NextResponse.json({ error: 'score must be an integer 1–5' }, { status: 400 });
  }
  // Per-real-IP cap (10 submissions / 10 min): stops cookie-clearing vote
  // stuffing and comment spam without hurting genuine users. Fail-open on
  // Redis errors so a Redis blip can't break rating entirely.
  if (!(await rateLimitN(`rating:${clientIp(req)}`, 10, 10 * 60 * 1000))) {
    return NextResponse.json({ error: 'Too many ratings from this connection. Please try again later.' }, { status: 429 });
  }
  const comment =
    typeof body.comment === 'string' && body.comment.trim()
      ? body.comment.trim().slice(0, MAX_COMMENT)
      : null;

  const session = await auth.api.getSession({ headers: req.headers });
  const userId = session?.user?.id ?? null;

  // Device id (anonymous dedup + identifying the caller's own vote).
  const jar = await cookies();
  let deviceId = jar.get(COOKIE)?.value ?? null;
  const newDevice = !deviceId;
  if (!deviceId) deviceId = randomUUID();

  try {
    if (userId) {
      await prisma.schoolRating.upsert({
        where: { schoolId_userId: { schoolId: school.id, userId } },
        create: { schoolId: school.id, userId, score, comment },
        update: { score, comment },
      });
    } else {
      await prisma.schoolRating.upsert({
        where: { schoolId_deviceId: { schoolId: school.id, deviceId } },
        create: { schoolId: school.id, deviceId, score, comment },
        update: { score, comment },
      });
    }

    const agg = await aggregate(school.id);
    await prisma.school.update({
      where: { id: school.id },
      data: { ratingAvg: agg.average, ratingCount: agg.count },
    });

    const res = NextResponse.json({ ...agg, myScore: score });
    if (newDevice) {
      res.cookies.set(COOKIE, deviceId, {
        httpOnly: true,
        sameSite: 'lax',
        secure: true,
        path: '/',
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  } catch (err) {
    console.error('[rating] failed', err);
    return NextResponse.json({ error: 'Could not save rating' }, { status: 500 });
  }
}