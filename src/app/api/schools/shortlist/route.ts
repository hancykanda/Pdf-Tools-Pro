import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';
import {
  SHORTLIST_COOKIE,
  SHORTLIST_COOKIE_MAX_AGE,
  getShortlistSlugs,
  newShortlistToken,
  readShortlistToken,
} from '@/lib/shortlist';

export const dynamic = 'force-dynamic';

export async function GET() {
  const slugs = await getShortlistSlugs();
  const token = await readShortlistToken();
  return NextResponse.json({ token, slugs, count: slugs.length });
}

/** Toggle one school in the visitor's shortlist. Creates the list on first save. */
export async function POST(req: NextRequest) {
  let body: { slug?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const slug = typeof body.slug === 'string' ? body.slug.trim() : '';
  if (!slug) return NextResponse.json({ error: 'slug required' }, { status: 400 });

  const school = await prisma.school.findUnique({ where: { slug }, select: { id: true, name: true } });
  if (!school) return NextResponse.json({ error: 'School not found' }, { status: 404 });

  let token = await readShortlistToken();
  let list = token
    ? await prisma.shortlist.findUnique({ where: { token }, select: { id: true, token: true } })
    : null;

  if (!list) {
    const user = await getCurrentUser().catch(() => null);
    token = newShortlistToken();
    list = await prisma.shortlist.create({
      data: { token, userId: user?.id ?? null },
      select: { id: true, token: true },
    });
  }

  const existing = await prisma.shortlistItem.findUnique({
    where: { shortlistId_schoolId: { shortlistId: list.id, schoolId: school.id } },
    select: { id: true },
  });

  let saved: boolean;
  if (existing) {
    await prisma.shortlistItem.delete({ where: { id: existing.id } });
    saved = false;
  } else {
    await prisma.shortlistItem.create({ data: { shortlistId: list.id, schoolId: school.id } });
    saved = true;
  }

  const count = await prisma.shortlistItem.count({ where: { shortlistId: list.id } });

  const res = NextResponse.json({ ok: true, saved, count, token: list.token, school: school.name });
  res.cookies.set(SHORTLIST_COOKIE, list.token, {
    maxAge: SHORTLIST_COOKIE_MAX_AGE,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure: process.env.NODE_ENV === 'production',
  });
  return res;
}