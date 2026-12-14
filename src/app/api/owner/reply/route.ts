import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Owner posts or updates a public reply to a review of the school they own. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  }

  let body: { ratingId?: unknown; reply?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const ratingId = typeof body.ratingId === 'string' ? body.ratingId : '';
  const reply = typeof body.reply === 'string' ? body.reply.trim().slice(0, 1000) : '';
  if (!ratingId || !reply) return NextResponse.json({ error: 'ratingId and reply required' }, { status: 400 });

  const rating = await prisma.schoolRating.findUnique({
    where: { id: ratingId },
    select: { id: true, school: { select: { ownerId: true } } },
  });
  if (!rating) return NextResponse.json({ error: 'Review not found' }, { status: 404 });

  const isOwner = rating.school.ownerId === user.id;
  if (!isOwner && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'You do not own this school' }, { status: 403 });
  }

  await prisma.schoolRating.update({
    where: { id: ratingId },
    data: { ownerReply: reply, ownerRepliedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}