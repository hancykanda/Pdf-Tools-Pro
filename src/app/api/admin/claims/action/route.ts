import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { claimStatusEmail, sendMail } from '@/lib/mail';

export const dynamic = 'force-dynamic';

/** Admin review of a school ownership claim: approve | reject. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Admins only' }, { status: 403 });

  let body: { claimId?: unknown; action?: unknown; note?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const claimId = typeof body.claimId === 'string' ? body.claimId : '';
  const action = typeof body.action === 'string' ? body.action : '';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 500) : '';
  if (!claimId || !['approve', 'reject'].includes(action)) {
    return NextResponse.json({ error: 'claimId and valid action required' }, { status: 400 });
  }

  const claim = await prisma.schoolClaim.findUnique({
    where: { id: claimId },
    select: {
      id: true, schoolId: true, userId: true, status: true,
      school: { select: { ownerId: true, name: true } },
      user: { select: { email: true, name: true, role: true } },
    },
  });
  if (!claim) return NextResponse.json({ error: 'Claim not found' }, { status: 404 });
  if (claim.status !== 'PENDING') return NextResponse.json({ error: 'This claim has already been reviewed' }, { status: 409 });

  if (action === 'reject') {
    await prisma.schoolClaim.update({
      where: { id: claim.id },
      data: { status: 'REJECTED', reviewedAt: new Date(), reviewerNote: note || null },
    });
    const msg = claimStatusEmail(claim.school.name, 'REJECTED', note);
    await sendMail(claim.user.email, msg.subject, msg.html);
    return NextResponse.json({ ok: true, status: 'REJECTED' });
  }

  if (claim.school.ownerId && claim.school.ownerId !== claim.userId) {
    return NextResponse.json({ error: 'This school is already owned by another account' }, { status: 409 });
  }
  const ownsAnother = await prisma.school.findFirst({
    where: { ownerId: claim.userId, NOT: { id: claim.schoolId } },
    select: { name: true },
  });
  if (ownsAnother) {
    return NextResponse.json({ error: `This applicant already manages “${ownsAnother.name}”.` }, { status: 409 });
  }

  await prisma.$transaction([
    prisma.school.update({
      where: { id: claim.schoolId },
      data: { ownerId: claim.userId, ownerVerified: true, claimedAt: claim.school.ownerId ? undefined : new Date() },
    }),
    prisma.schoolClaim.update({
      where: { id: claim.id },
      data: { status: 'APPROVED', reviewedAt: new Date(), reviewerNote: note || null },
    }),
    // An approved teacher/student account becomes a school-owner account so
    // the owner console is reachable (ADMIN keeps its role).
    ...(claim.user.role === 'ADMIN'
      ? []
      : [prisma.user.update({ where: { id: claim.userId }, data: { role: 'SCHOOL_OWNER' } })]),
    // Any other pending claims for the same school are now moot.
    prisma.schoolClaim.updateMany({
      where: { schoolId: claim.schoolId, status: 'PENDING', NOT: { id: claim.id } },
      data: { status: 'REJECTED', reviewedAt: new Date(), reviewerNote: 'Another claim was approved for this school.' },
    }),
  ]);

  const msg = claimStatusEmail(claim.school.name, 'APPROVED', note);
  await sendMail(claim.user.email, msg.subject, msg.html);
  return NextResponse.json({ ok: true, status: 'APPROVED' });
}
