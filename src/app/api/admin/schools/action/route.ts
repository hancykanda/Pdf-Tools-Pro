import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/** Admin actions on a school's ownership: verify | unverify | unclaim. */
export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'ADMIN') return NextResponse.json({ error: 'Admins only' }, { status: 403 });

  let body: { schoolId?: unknown; action?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }
  const schoolId = typeof body.schoolId === 'string' ? body.schoolId : '';
  const action = typeof body.action === 'string' ? body.action : '';
  if (!schoolId || !['verify', 'unverify', 'unclaim'].includes(action)) {
    return NextResponse.json({ error: 'schoolId and valid action required' }, { status: 400 });
  }

  const data =
    action === 'verify'
      ? { ownerVerified: true }
      : action === 'unverify'
        ? { ownerVerified: false }
        : { ownerId: null, ownerVerified: false, claimedAt: null };

  await prisma.school.update({ where: { id: schoolId }, data });
  return NextResponse.json({ ok: true });
}