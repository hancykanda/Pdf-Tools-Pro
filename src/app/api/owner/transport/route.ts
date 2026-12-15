import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

type RouteInput = { name?: unknown; stops?: unknown; fare?: unknown; pickup?: unknown; dropoff?: unknown; notes?: unknown };

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const stopsOf = (v: unknown): string[] => {
  const list = Array.isArray(v) ? v : typeof v === 'string' ? v.split(/[\n,]/) : [];
  return list
    .map((s) => (typeof s === 'string' ? s.trim().slice(0, 80) : ''))
    .filter(Boolean)
    .slice(0, 20);
};

/** Replace the school's transport routes with the submitted list. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Only school owners can edit transport routes' }, { status: 403 });
  }

  let body: { routes?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  if (!Array.isArray(body.routes)) return NextResponse.json({ error: 'routes must be an array' }, { status: 400 });
  if (body.routes.length > 12) return NextResponse.json({ error: 'Up to 12 routes are allowed' }, { status: 400 });

  const school = await prisma.school.findFirst({ where: { ownerId: user.id }, select: { id: true } });
  if (!school) return NextResponse.json({ error: 'No school linked to your account' }, { status: 404 });

  const routes = (body.routes as RouteInput[])
    .map((r, i) => ({
      schoolId: school.id,
      name: text(r.name, 120) || `Route ${i + 1}`,
      stops: JSON.stringify(stopsOf(r.stops)),
      fare: text(r.fare, 80) || null,
      pickup: text(r.pickup, 80) || null,
      dropoff: text(r.dropoff, 80) || null,
      notes: text(r.notes, 400) || null,
      sortOrder: i,
      active: true,
    }))
    .filter((r) => JSON.parse(r.stops).length > 0 || r.notes);

  await prisma.$transaction([
    prisma.schoolTransportRoute.deleteMany({ where: { schoolId: school.id } }),
    ...(routes.length ? [prisma.schoolTransportRoute.createMany({ data: routes })] : []),
  ]);

  return NextResponse.json({ ok: true, count: routes.length });
}