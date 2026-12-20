import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { claimStatusEmail, sendMail } from '@/lib/mail';

export const dynamic = 'force-dynamic';

// Behind the nginx proxy `req.url` can be the internal localhost:3001 URL;
// always redirect visitors to the public canonical domain.
const SITE = 'https://zevpdf.com';
const toSite = (path: string) => NextResponse.redirect(new URL(path, SITE));

/**
 * Email proof for a school ownership claim. The token is emailed to the
 * applicant's work address; opening this link is what actually grants trust.
 * A matching domain is only a convenience for auto-approval AFTER proof.
 */
export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')?.trim() || '';
  const fail = (reason: string) =>
    toSite(`/owner/claim?verify_error=${encodeURIComponent(reason)}`);

  if (!token || !/^[a-f0-9]{48}$/.test(token)) return fail('invalid-link');

  const claim = await prisma.schoolClaim.findUnique({
    where: { verifyToken: token },
    select: {
      id: true, userId: true, schoolId: true, status: true, method: true,
      emailVerified: true, verifyTokenExpires: true, workEmail: true,
      user: { select: { email: true, role: true } },
      school: { select: { name: true, slug: true, ownerId: true } },
    },
  });
  if (!claim) return fail('invalid-link');

  // Idempotent: re-opening an already verified link is harmless.
  if (claim.emailVerified) {
    return toSite('/owner?verified=1');
  }
  if (claim.verifyTokenExpires && claim.verifyTokenExpires < new Date()) return fail('expired');
  if (claim.status !== 'PENDING') return fail('already-reviewed');

  // Another person may have been approved in the meantime.
  if (claim.school.ownerId && claim.school.ownerId !== claim.userId) return fail('already-claimed');

  const alreadyOwnsAnother = await prisma.school.findFirst({
    where: { ownerId: claim.userId, NOT: { id: claim.schoolId } },
    select: { name: true },
  });
  const shouldApprove = claim.method === 'domain' && !claim.school.ownerId && !alreadyOwnsAnother;
  const data = shouldApprove
    ? { emailVerified: true, verifyToken: null, verifyTokenExpires: null, status: 'APPROVED' as const, reviewedAt: new Date() }
    : { emailVerified: true, verifyToken: null, verifyTokenExpires: null, reviewerNote: 'Work email verified; awaiting manual review.' };

  await prisma.$transaction([
    prisma.schoolClaim.update({ where: { id: claim.id }, data }),
    ...(shouldApprove
      ? [
          prisma.school.update({
            where: { id: claim.schoolId },
            data: { ownerId: claim.userId, ownerVerified: true, claimedAt: new Date() },
          }),
        ]
      : []),
    ...(shouldApprove && claim.user.role !== 'ADMIN'
      ? [prisma.user.update({ where: { id: claim.userId }, data: { role: 'SCHOOL_OWNER' } })]
      : []),
  ]);

  if (shouldApprove) {
    const msg = claimStatusEmail(claim.school.name, 'APPROVED');
    await sendMail(claim.user.email || claim.workEmail, msg.subject, msg.html);
  }

  return toSite(shouldApprove ? '/owner?verified=1' : '/owner/claim?email_verified=1');
}
