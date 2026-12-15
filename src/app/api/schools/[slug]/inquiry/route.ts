import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clean, clientHash, isEmail, isPhoneish, rateLimit } from '@/lib/leads';

export const dynamic = 'force-dynamic';

/** Store a parent's inquiry or callback request for one school. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const ipHash = await clientHash();
  const rl = rateLimit(`inquiry:${ipHash}`, 8, 10 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many messages. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  // Honeypot: bots fill this, humans never see it.
  if (clean(body.company, 50)) return NextResponse.json({ ok: true });

  const kind = body.kind === 'callback' ? 'callback' : 'inquiry';
  const name = clean(body.name, 120);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 40);
  const message = clean(body.message, 2000);
  const preferredTime = clean(body.preferredTime, 80);
  const source = clean(body.source, 40) || 'school profile';

  if (name.length < 2) return NextResponse.json({ error: 'Please enter your name' }, { status: 400 });
  if (!isEmail(email)) return NextResponse.json({ error: 'Please enter a valid email address' }, { status: 400 });
  if (phone && !isPhoneish(phone)) return NextResponse.json({ error: 'Please enter a valid phone number' }, { status: 400 });
  if (kind === 'callback' && !phone) return NextResponse.json({ error: 'A phone number is required for a call back' }, { status: 400 });
  if (kind === 'inquiry' && message.length < 10) return NextResponse.json({ error: 'Please write a short message (at least 10 characters)' }, { status: 400 });

  const school = await prisma.school.findUnique({ where: { slug }, select: { id: true, name: true, published: true } });
  if (!school || !school.published) return NextResponse.json({ error: 'School not found' }, { status: 404 });

  const inquiry = await prisma.schoolInquiry.create({
    data: {
      schoolId: school.id,
      kind,
      name,
      email,
      phone: phone || null,
      message: message || null,
      preferredTime: preferredTime || null,
      source,
      ipHash,
    },
    select: { id: true },
  });

  return NextResponse.json({ ok: true, id: inquiry.id, deliveredTo: school.name });
}