import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailDomain(email: string): string | null {
  const part = email.split('@')[1];
  return part ? part.toLowerCase().replace(/^www\./, '') : null;
}

function websiteDomain(website: string | null): string | null {
  if (!website) return null;
  try {
    const url = new URL(website.startsWith('http') ? website : `https://${website}`);
    return url.hostname.toLowerCase().replace(/^www\./, '');
  } catch {
    return null;
  }
}

/**
 * Submit a claim for a school profile.
 * - Approved instantly only when the applicant's email is on the school's own domain.
 * - Everything else stays PENDING for manual review by an admin.
 * The school is never linked to the applicant until the claim is approved.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Only school-owner accounts can claim a school' }, { status: 403 });
  }

  let body: { slug?: unknown; role?: unknown; workEmail?: unknown; phone?: unknown; note?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
  const role = typeof body.role === 'string' ? body.role.trim().slice(0, 80) : '';
  const workEmail = typeof body.workEmail === 'string' ? body.workEmail.trim().toLowerCase() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 40) : '';
  const note = typeof body.note === 'string' ? body.note.trim().slice(0, 800) : '';

  if (!slug) return NextResponse.json({ error: 'School is required' }, { status: 400 });
  if (!EMAIL_RE.test(workEmail)) return NextResponse.json({ error: 'Enter a valid work email address' }, { status: 400 });
  if (!role) return NextResponse.json({ error: 'Tell us your role at the school' }, { status: 400 });

  const school = await prisma.school.findUnique({
    where: { slug },
    select: { id: true, name: true, website: true, ownerId: true },
  });
  if (!school) return NextResponse.json({ error: 'School not found' }, { status: 404 });

  if (school.ownerId && school.ownerId !== user.id) {
    return NextResponse.json({ error: 'This school profile has already been claimed.' }, { status: 409 });
  }

  // One school per owner keeps the console and verification simple.
  const existingOwned = await prisma.school.findFirst({
    where: { ownerId: user.id, NOT: { id: school.id } },
    select: { name: true },
  });
  if (existingOwned) {
    return NextResponse.json({ error: `You already manage “${existingOwned.name}”. Contact support to change it.` }, { status: 409 });
  }

  const domain = emailDomain(workEmail);
  const host = websiteDomain(school.website);
  const domainMatch = !!(domain && host && (domain === host || domain.endsWith(`.${host}`)));

  const claimData = {
    role,
    workEmail,
    phone: phone || null,
    note: note || null,
    status: domainMatch ? 'APPROVED' : 'PENDING',
    method: domainMatch ? 'domain' : 'manual',
    reviewedAt: domainMatch ? new Date() : null,
  };

  const claim = await prisma.schoolClaim.upsert({
    where: { schoolId_userId: { schoolId: school.id, userId: user.id } },
    create: { schoolId: school.id, userId: user.id, ...claimData },
    update: claimData,
    select: { id: true, status: true },
  });

  if (domainMatch) {
    await prisma.school.update({
      where: { id: school.id },
      data: { ownerId: user.id, ownerVerified: true, claimedAt: new Date() },
    });
  }

  return NextResponse.json({ ok: true, status: claim.status, slug, claimId: claim.id });
}
