import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

type Body = Record<string, unknown>;

const str = (v: unknown, max = 400): string | null => {
  if (v === undefined) return null; // not provided
  if (v === null || v === '') return null;
  if (typeof v !== 'string') return null;
  return v.trim().slice(0, max) || null;
};

const arrJson = (v: unknown): string | null => {
  if (v === undefined) return null;
  if (Array.isArray(v)) return JSON.stringify(v.filter((x) => typeof x === 'string').slice(0, 60));
  if (typeof v === 'string') {
    const items = v.split('\n').map((s) => s.trim()).filter(Boolean).slice(0, 60);
    return JSON.stringify(items);
  }
  return null;
};

/** Update the caller's own school profile. Admins may pass ?id= to edit any school. */
export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  }

  const idParam = new URL(req.url).searchParams.get('id');
  let school;
  if (user.role === 'ADMIN' && idParam) {
    school = await prisma.school.findUnique({ where: { id: idParam }, select: { id: true } });
  } else {
    school = await prisma.school.findFirst({ where: { ownerId: user.id }, select: { id: true } });
  }
  if (!school) return NextResponse.json({ error: 'No school linked to your account yet.' }, { status: 404 });

  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  const textFields: [string, number][] = [
    ['description', 6000], ['tagline', 300], ['phone', 60], ['phone2', 60],
    ['email', 160], ['website', 300], ['facebookUrl', 300], ['twitterUrl', 300],
    ['address', 300], ['curriculum', 300], ['feePrimary', 120], ['feeNursery', 120],
    ['logoUrl', 600], ['coverUrl', 600], ['studentRatio', 60],
  ];
  for (const [f, max] of textFields) {
    if (f in body) data[f] = str(body[f], max);
  }
  for (const f of ['subjects', 'combinations']) {
    if (f in body) data[f] = arrJson(body[f]);
  }
  if ('gallery' in body) data.gallery = arrJson(body.gallery);
  if ('foundedYear' in body) {
    const y = Number(body.foundedYear);
    data.foundedYear = Number.isFinite(y) && y > 1800 && y < 2100 ? Math.trunc(y) : null;
  }
  if ('teachersCount' in body) {
    const n = Number(body.teachersCount);
    data.teachersCount = Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null;
  }
  if ('studentsCount' in body) {
    const n = Number(body.studentsCount);
    data.studentsCount = Number.isFinite(n) && n >= 0 ? Math.trunc(n) : null;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
  }

  await prisma.school.update({ where: { id: school.id }, data });
  return NextResponse.json({ ok: true });
}