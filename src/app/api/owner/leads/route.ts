import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const INQUIRY_STATUS = ['NEW', 'RESPONDED', 'CLOSED', 'SPAM'];
const APPLICATION_STATUS = ['NEW', 'REVIEWING', 'OFFERED', 'DECLINED', 'CLOSED'];

/** Update the status of an inquiry or application belonging to the caller's school. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  let body: { type?: unknown; id?: unknown; status?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const type = body.type === 'application' ? 'application' : body.type === 'inquiry' ? 'inquiry' : '';
  const id = typeof body.id === 'string' ? body.id : '';
  const status = typeof body.status === 'string' ? body.status.toUpperCase() : '';
  if (!type || !id) return NextResponse.json({ error: 'type and id required' }, { status: 400 });

  const allowed = type === 'inquiry' ? INQUIRY_STATUS : APPLICATION_STATUS;
  if (!allowed.includes(status)) return NextResponse.json({ error: 'Invalid status' }, { status: 400 });

  const school = await prisma.school.findFirst({
    where: user.role === 'ADMIN' ? {} : { ownerId: user.id },
    select: { id: true },
  });
  if (!school) return NextResponse.json({ error: 'No school linked to your account' }, { status: 404 });

  if (type === 'inquiry') {
    const row = await prisma.schoolInquiry.findFirst({ where: { id, schoolId: school.id }, select: { id: true } });
    if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.schoolInquiry.update({ where: { id }, data: { status } });
  } else {
    const row = await prisma.schoolApplication.findFirst({ where: { id, schoolId: school.id }, select: { id: true } });
    if (!row) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await prisma.schoolApplication.update({ where: { id }, data: { status } });
  }

  return NextResponse.json({ ok: true, status });
}