import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clean, clientHash, isEmail, isPhoneish, rateLimit } from '@/lib/leads';

export const dynamic = 'force-dynamic';

type Payload = Record<string, unknown>;

function parse(body: Payload) {
  const studentName = clean(body.studentName, 120);
  const parentName = clean(body.parentName, 120);
  const email = clean(body.email, 160).toLowerCase();
  const phone = clean(body.phone, 40);
  const dob = clean(body.dob, 20);
  const sex = clean(body.sex, 20);
  const level = clean(body.level, 60);
  const year = clean(body.year, 20);
  const notes = clean(body.notes, 1500);
  return { studentName, parentName, email, phone, dob, sex, level, year, notes };
}

/** Apply to one school. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const ipHash = await clientHash();
  const rl = rateLimit(`apply:${ipHash}`, 5, 15 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many applications. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });
  }

  let body: Payload;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (clean(body.company, 50)) return NextResponse.json({ ok: true });

  const data = parse(body);
  if (data.studentName.length < 2) return NextResponse.json({ error: 'Enter the student’s name' }, { status: 400 });
  if (data.parentName.length < 2) return NextResponse.json({ error: 'Enter the parent or guardian’s name' }, { status: 400 });
  if (!isEmail(data.email)) return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  if (!isPhoneish(data.phone)) return NextResponse.json({ error: 'Enter a valid phone number' }, { status: 400 });

  const school = await prisma.school.findUnique({ where: { slug }, select: { id: true, published: true, name: true } });
  if (!school || !school.published) return NextResponse.json({ error: 'School not found' }, { status: 404 });

  const application = await prisma.schoolApplication.create({
    data: { schoolId: school.id, ...data, ipHash },
    select: { id: true },
  });

  return NextResponse.json({ ok: true, id: application.id, school: school.name });
}