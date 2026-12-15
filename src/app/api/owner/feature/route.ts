import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

type Body = { featured?: unknown; slug?: unknown };

/**
 * Toggle the "featured" flag for a school.
 * A school owner may only feature their own school (ownerId === user.id).
 * Admins may also pass an optional `slug` to feature any school.
 */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  }

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  if (typeof body.featured !== 'boolean') {
    return NextResponse.json({ error: '`featured` must be a boolean' }, { status: 400 });
  }
  const featured = body.featured;

  let school;
  if (user.role === 'ADMIN' && typeof body.slug === 'string' && body.slug.trim()) {
    school = await prisma.school.findUnique({
      where: { slug: body.slug.trim() },
      select: { id: true },
    });
  } else {
    school = await prisma.school.findFirst({
      where: { ownerId: user.id },
      select: { id: true },
    });
  }
  if (!school) return NextResponse.json({ error: 'No school linked to your account yet.' }, { status: 404 });

  await prisma.school.update({ where: { id: school.id }, data: { featured } });
  return NextResponse.json({ ok: true, featured });
}
