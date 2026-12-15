import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const PACKAGES: Record<string, { days: number; price: string }> = {
  '30': { days: 30, price: 'TZS 50,000' },
  '90': { days: 90, price: 'TZS 120,000' },
};

/** Request sponsored placement for the caller's own school. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Only school owners can request sponsorship' }, { status: 403 });
  }

  let body: { package?: unknown; phone?: unknown; note?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const pkg = typeof body.package === 'string' && PACKAGES[body.package] ? body.package : '30';
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';

  const school = await prisma.school.findFirst({ where: { ownerId: user.id }, select: { id: true, name: true, sponsoredUntil: true } });
  if (!school) return NextResponse.json({ error: 'No school linked to your account yet.' }, { status: 404 });

  const pending = await prisma.schoolSponsorship.findFirst({
    where: { schoolId: school.id, status: 'PENDING' },
    select: { id: true },
  });
  if (pending) {
    return NextResponse.json({ error: 'You already have a sponsorship request waiting for review.' }, { status: 409 });
  }

  const request = await prisma.schoolSponsorship.create({
    data: {
      schoolId: school.id,
      requestedBy: user.id,
      package: pkg,
      price: PACKAGES[pkg].price,
      phone: phone || null,
      note: note || null,
    },
    select: { id: true, package: true, price: true },
  });

  return NextResponse.json({ ok: true, request });
}