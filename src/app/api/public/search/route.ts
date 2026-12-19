import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q')?.trim().slice(0, 100);
  if (!q || q.length < 2) return NextResponse.json({ items: [] });
  try {
    const [resources, papers] = await Promise.all([
      prisma.resource.findMany({
        where: { published: true, OR: [
          { title: { contains: q } }, { subject: { contains: q } },
          { textContent: { contains: q } },
        ] },
        select: { id: true, title: true, category: true, level: true, subject: true, contentHtml: true },
        take: 20,
        orderBy: { downloadCount: 'desc' },
      }),
      prisma.pastPaper.findMany({
        where: { OR: [
          { title: { contains: q } }, { subject: { contains: q } }, { level: { contains: q } },
        ] },
        select: { id: true, title: true, level: true, subject: true, year: true },
        take: 20,
        orderBy: { downloadCount: 'desc' },
      }),
    ]);
    return NextResponse.json({
      items: [
        ...resources.map(r => ({ ...r, kind: 'resource', hasText: Boolean(r.contentHtml) })),
        ...papers.map(p => ({ ...p, kind: 'paper' })),
      ],
    });
  } catch (e) {
    console.error('Search error:', e);
    return NextResponse.json({ error: 'Search failed' }, { status: 500 });
  }
}
