import { NextRequest, NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import { clientIp, rateLimitN } from '@/lib/ratelimit';
import { claimVerificationEmail, mailConfigured, sendMail } from '@/lib/mail';

export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const TOKEN_MS = 24 * 60 * 60 * 1000;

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

function safeEvidenceUrl(value: string): string | null {
  if (!value) return null;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' ? u.toString().slice(0, 500) : null;
  } catch {
    return null;
  }
}

/**
 * Submit a school ownership claim.
 *
 * Any signed-in user may apply (a teacher is a legitimate claimant). The work
 * email must be confirmed via a token link before ownership can be granted —
 * a typed-in domain is NOT proof. Once confirmed, a claim with a matching
 * school domain is approved automatically; everything else goes to an admin.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // Cheap abuse control (5 submissions / 10 min per account and real IP).
  if (!(await rateLimitN(`claim:user:${user.id}`, 5, 10 * 60 * 1000)) ||
      !(await rateLimitN(`claim:ip:${clientIp(req)}`, 5, 10 * 60 * 1000))) {
    return NextResponse.json({ error: 'Too many claim submissions. Try again later.' }, { status: 429 });
  }

  let body: { slug?: unknown; role?: unknown; workEmail?: unknown; phone?: unknown; note?: unknown; evidenceUrl?: unknown };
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
  const evidenceUrl = safeEvidenceUrl(typeof body.evidenceUrl === 'string' ? body.evidenceUrl.trim() : '');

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
  const verifyToken = randomBytes(24).toString('hex');

  const claim = await prisma.schoolClaim.upsert({
    where: { schoolId_userId: { schoolId: school.id, userId: user.id } },
    create: {
      schoolId: school.id, userId: user.id, role, workEmail,
      phone: phone || null, note: note || null, evidenceUrl,
      status: 'PENDING', method: domainMatch ? 'domain' : 'manual',
      emailVerified: false, verifyToken, verifyTokenExpires: new Date(Date.now() + TOKEN_MS),
    },
    update: {
      role, workEmail, phone: phone || null, note: note || null, evidenceUrl,
      status: 'PENDING', method: domainMatch ? 'domain' : 'manual',
      emailVerified: false, verifyToken, verifyTokenExpires: new Date(Date.now() + TOKEN_MS),
      reviewerNote: null, reviewedAt: null,
    },
    select: { id: true, status: true },
  });

  let mailSent = false;
  if (mailConfigured()) {
    const origin = process.env.NEXT_PUBLIC_APP_URL || 'https://zevpdf.com';
    const msg = claimVerificationEmail(school.name, `${origin}/api/owner/claim/verify?token=${verifyToken}`);
    mailSent = await sendMail(workEmail, msg.subject, msg.html);
  } else {
    console.warn('[claim] mail not configured — claim stays pending for manual verification');
  }

  return NextResponse.json({
    ok: true,
    status: claim.status,
    slug,
    claimId: claim.id,
    mailSent,
    warning: mailSent ? undefined : 'We could not send a verification email. An admin will review your claim manually.',
  });
}
