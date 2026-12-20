import { NextRequest, NextResponse } from 'next/server';
import { SITE_URL } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { getQuota } from '@/lib/pastPaperQuota';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 15;

/** GET /api/public/past-papers?level=&subject=&year=&page= — public browser. */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const level = searchParams.get('level')?.trim();
    const subject = searchParams.get('subject')?.trim();
    const year = searchParams.get('year')?.trim();
    const pageParam = Number(searchParams.get('page') ?? '1');
    const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;

    // Options are scoped to the selected class so the dropdowns stay relevant.
    const levels = await prisma.pastPaper.findMany({
      where: subject ? { subject } : undefined,
      select: { level: true },
      distinct: ['level'],
      orderBy: { level: 'asc' },
    });
    const subjects = await prisma.pastPaper.findMany({
      where: level ? { level } : undefined,
      select: { subject: true },
      distinct: ['subject'],
      orderBy: { subject: 'asc' },
    });
    const years = await prisma.pastPaper.findMany({
      where: {
        ...(level ? { level } : {}),
        ...(subject ? { subject } : {}),
      },
      select: { year: true },
      distinct: ['year'],
      orderBy: { year: 'desc' },
    });

    // Do not show any papers until the user picks at least a class and a subject.
    const ready = Boolean(level && subject);
    const where: Record<string, unknown> = {};
    if (level) where.level = level;
    if (subject) where.subject = subject;
    if (year && /^\d{4}$/.test(year)) where.year = Number(year);

    let items: Array<{
      id: string; level: string; subject: string; year: number; title: string;
      paperFileName: string; paperSize: number; markingSchemeFileName: string | null;
      markingSchemeSize: number | null; downloadCount: number;
    }> = [];
    let total = 0;
    let totalPages = 0;
    if (ready) {
      total = await prisma.pastPaper.count({ where });
      totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
      const safePage = Math.min(page, totalPages);
      items = await prisma.pastPaper.findMany({
        where,
        orderBy: [{ year: 'desc' }, { title: 'asc' }],
        skip: (safePage - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true,
          level: true,
          subject: true,
          year: true,
          title: true,
          paperFileName: true,
          paperSize: true,
          markingSchemeFileName: true,
          markingSchemeSize: true,
          downloadCount: true,
        },
      });
    }

    const quota = await getQuota();
    const body = {
      options: {
        levels: levels.map((r) => r.level),
        subjects: subjects.map((r) => r.subject),
        years: years.map((r) => r.year),
      },
      items,
      quota,
      ready,
      page: ready ? Math.min(page, totalPages) : 1,
      pageSize: PAGE_SIZE,
      total,
      totalPages,
    };
    const res = NextResponse.json(body);
    // Pagination metadata so crawlers / clients can discover page 2, 3, ...
    res.headers.set('X-Total', String(total));
    res.headers.set('X-Total-Pages', String(totalPages));
    res.headers.set('X-Page', String(body.page));
    res.headers.set('X-Per-Page', String(PAGE_SIZE));
    const baseUrl = SITE_URL + '/past-papers';
    const linkParts: string[] = [];
    if (body.page > 1) {
      const prevParams = new URLSearchParams();
      prevParams.set('page', String(body.page - 1));
      linkParts.push(`<${baseUrl}?${prevParams.toString()}>; rel="prev"`);
    }
    if (body.page < totalPages) {
      const nextParams = new URLSearchParams();
      nextParams.set('page', String(body.page + 1));
      linkParts.push(`<${baseUrl}?${nextParams.toString()}>; rel="next"`);
    }
    if (linkParts.length > 0) {
      res.headers.set('Link', linkParts.join(', '));
    }
    return res;
  } catch (error) {
    console.error('Public past papers error:', error);
    return NextResponse.json({ error: 'Failed to load past papers' }, { status: 500 });
  }
}
