import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { clientIp, rateLimitN } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

/** Increment a school's view counter (called once per visitor session by the client). */
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    // Cheap abuse control: max 30 views / 5 min per real IP (`x-real-ip` is set
    // by nginx, not spoofable). View counts are display-only, so failing open
    // when Redis is down is fine.
    if (!(await rateLimitN(`view:${clientIp(req)}:${slug}`, 30, 5 * 60 * 1000))) {
      return NextResponse.json({ ok: true, limited: true });
    }
    const school = await prisma.school.findFirst({ where: { slug }, select: { id: true } });
    if (!school) return NextResponse.json({ ok: false }, { status: 404 });
    await prisma.school.update({ where: { id: school.id }, data: { viewCount: { increment: 1 } } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}