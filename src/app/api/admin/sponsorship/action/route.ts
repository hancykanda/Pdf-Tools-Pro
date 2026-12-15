import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Approve or reject a school sponsorship request (admins only). */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Admins only' }, { status: 403 });

  let body: { id?: unknown; action?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const id = typeof body.id === 'string' ? body.id : '';
  const action = body.action === 'approve' ? 'approve' : body.action === 'reject' ? 'reject' : '';
  if (!id || !action) return NextResponse.json({ error: 'id and action required' }, { status: 400 });

  const request = await prisma.schoolSponsorship.findUnique({
    where: { id },
    select: { id: true, schoolId: true, package: true, status: true },
  });
  if (!request) return NextResponse.json({ error: 'Request not found' }, { status: 404 });
  if (request.status !== 'PENDING') return NextResponse.json({ error: 'This request has already been reviewed' }, { status: 409 });

  if (action === 'reject') {
    await prisma.schoolSponsorship.update({
      where: { id },
      data: { status: 'REJECTED', reviewedAt: new Date() },
    });
    return NextResponse.json({ ok: true, status: 'REJECTED' });
  }

  const days = request.package === '90' ? 90 : 30;
  const now = new Date();
  const school = await prisma.school.findUnique({ where: { id: request.schoolId }, select: { sponsoredUntil: true } });
  const base = school?.sponsoredUntil && school.sponsoredUntil > now ? school.sponsoredUntil : now;
  const endsAt = new Date(base.getTime() + days * DAY_MS);

  await prisma.$transaction([
    prisma.school.update({ where: { id: request.schoolId }, data: { sponsoredUntil: endsAt } }),
    prisma.schoolSponsorship.update({
      where: { id },
      data: { status: 'APPROVED', reviewedAt: now, startsAt: now, endsAt },
    }),
  ]);

  return NextResponse.json({ ok: true, status: 'APPROVED', endsAt });
}