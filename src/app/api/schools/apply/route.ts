import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clean, clientHash, isEmail, isPhoneish, rateLimit } from '@/lib/leads';

export const dynamic = 'force-dynamic';

/**
 * Unified application: one profile, several schools.
 * Accepts `{ schools: string[], studentName, parentName, email, phone, ... }`.
 * Everything is created in a single transaction so a partial submission is
 * impossible.
 */
export async function POST(req: NextRequest) {
  const ipHash = await clientHash();
  const rl = rateLimit(`apply-multi:${ipHash}`, 3, 20 * 60 * 1000);
  if (!rl.ok) {
    return NextResponse.json({ error: 'Too many applications. Please try again shortly.' }, { status: 429, headers: { 'Retry-After': String(rl.retryAfter) } });
  }

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (clean(body.company, 50)) return NextResponse.json({ ok: true });

  const requested = Array.isArray(body.schools) ? body.schools : [];
  const slugs = [...new Set(requested.filter((s): s is string => typeof s === 'string').map((s) => s.trim()).slice(0, 8))];
  if (slugs.length === 0) return NextResponse.json({ error: 'Choose at least one school' }, { status: 400 });

  const data = {
    studentName: clean(body.studentName, 120),
    parentName: clean(body.parentName, 120),
    email: clean(body.email, 160).toLowerCase(),
    phone: clean(body.phone, 40),
    dob: clean(body.dob, 20),
    sex: clean(body.sex, 20),
    level: clean(body.level, 60),
    year: clean(body.year, 20),
    notes: clean(body.notes, 1500),
  };
  if (data.studentName.length < 2) return NextResponse.json({ error: 'Enter the student’s name' }, { status: 400 });
  if (data.parentName.length < 2) return NextResponse.json({ error: 'Enter the parent or guardian’s name' }, { status: 400 });
  if (!isEmail(data.email)) return NextResponse.json({ error: 'Enter a valid email address' }, { status: 400 });
  if (!isPhoneish(data.phone)) return NextResponse.json({ error: 'Enter a valid phone number' }, { status: 400 });

  const schools = await prisma.school.findMany({
    where: { slug: { in: slugs }, published: true },
    select: { id: true, name: true, slug: true },
  });
  if (schools.length === 0) return NextResponse.json({ error: 'None of those schools could be found' }, { status: 404 });

  await prisma.$transaction(
    schools.map((school) =>
      prisma.schoolApplication.create({
        data: { schoolId: school.id, ...data, ipHash },
      }),
    ),
  );

  return NextResponse.json({
    ok: true,
    count: schools.length,
    schools: schools.map((s) => s.name),
    missing: slugs.filter((slug) => !schools.some((s) => s.slug === slug)),
  });
}