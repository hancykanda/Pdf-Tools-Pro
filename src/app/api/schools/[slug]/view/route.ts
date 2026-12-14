import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/** Increment a school's view counter (called once per visitor session by the client). */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const school = await prisma.school.findFirst({ where: { slug }, select: { id: true } });
    if (!school) return NextResponse.json({ ok: false }, { status: 404 });
    await prisma.school.update({ where: { id: school.id }, data: { viewCount: { increment: 1 } } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}