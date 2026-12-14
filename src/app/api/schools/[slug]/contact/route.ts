import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/** Count a contact action (call / email / website) for owner analytics. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const school = await prisma.school.findFirst({ where: { slug }, select: { id: true } });
    if (!school) return NextResponse.json({ ok: false }, { status: 404 });
    await prisma.school.update({ where: { id: school.id }, data: { contactClicks: { increment: 1 } } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}