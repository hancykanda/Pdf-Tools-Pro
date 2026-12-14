import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Claim a school profile for the signed-in school owner. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Only school owners can claim a school' }, { status: 403 });
  }

  let body: { slug?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
  if (!slug) return NextResponse.json({ error: 'slug required' }, { status: 400 });

  const school = await prisma.school.findUnique({ where: { slug }, select: { id: true, ownerId: true, name: true } });
  if (!school) return NextResponse.json({ error: 'School not found' }, { status: 404 });

  if (school.ownerId && school.ownerId !== user.id) {
    return NextResponse.json({ error: 'This school has already been claimed by another owner.' }, { status: 409 });
  }

  // One school per owner (keeps the dashboard and verification simple).
  const existing = await prisma.school.findFirst({
    where: { ownerId: user.id, NOT: { id: school.id } },
    select: { name: true, slug: true },
  });
  if (existing) {
    return NextResponse.json(
      { error: `You already manage “${existing.name}”. Contact support to change it.` },
      { status: 409 },
    );
  }

  await prisma.school.update({
    where: { id: school.id },
    data: { ownerId: user.id, claimedAt: new Date(), ownerVerified: true },
  });

  return NextResponse.json({ ok: true, slug });
}