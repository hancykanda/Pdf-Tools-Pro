import { NextRequest, NextResponse } from 'next/server';
import { SITE_URL } from '@/lib/seo';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';
const PAGE_SIZE = 15;

/** GET /api/public/resources?category=&level=&subject=&medium=&page= */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category')?.trim();
    const level = searchParams.get('level')?.trim();
    const subject = searchParams.get('subject')?.trim();
    const medium = searchParams.get('medium')?.trim();
    const pageParam = Number(searchParams.get('page') ?? '1');
    const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;

    const where: Record<string, unknown> = { published: true };
    if (category) where.category = category;
    if (level) where.level = level;
    if (subject) where.subject = subject;
    if (medium) where.medium = medium;

    const [total, optionsRows, items] = await Promise.all([
      prisma.resource.count({ where }),
      prisma.resource.findMany({ where: { published: true }, select: { category: true, level: true, subject: true, medium: true }, distinct: ['category', 'level', 'subject', 'medium'] }),
      prisma.resource.findMany({
        where,
        orderBy: [{ level: 'asc' }, { subject: 'asc' }, { title: 'asc' }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
        select: {
          id: true, title: true, category: true, level: true, subject: true,
          medium: true, fileName: true, fileSize: true, downloadCount: true, createdAt: true,
          textContent: true, fileUrl: true,
        },
      }),
    ]);

    const categories = Array.from(new Set(optionsRows.map((r) => r.category))).sort();
    const levels = Array.from(new Set(optionsRows.map((r) => r.level))).sort();
    const subjects = Array.from(new Set(optionsRows.map((r) => r.subject))).sort();
    const mediums = Array.from(new Set(optionsRows.map((r) => r.medium))).sort();
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    const itemsForClient = items.map((item) => ({
      id: item.id, title: item.title, category: item.category, level: item.level,
      subject: item.subject, medium: item.medium, fileName: item.fileName,
      fileSize: item.fileSize, downloadCount: item.downloadCount,
      createdAt: item.createdAt, hasText: Boolean(item.textContent && item.textContent.length > 200),
      isExternal: item.fileUrl.startsWith('http'),
    }));

    const body = {
      options: { categories, levels, subjects, mediums },
      items: itemsForClient,
      total,
      page: Math.min(page, totalPages),
      totalPages,
      pageSize: PAGE_SIZE,
    };
    const res = NextResponse.json(body);
    // Pagination metadata so crawlers / clients can discover page 2, 3, ...
    res.headers.set('X-Total', String(total));
    res.headers.set('X-Total-Pages', String(totalPages));
    res.headers.set('X-Page', String(body.page));
    res.headers.set('X-Per-Page', String(PAGE_SIZE));
    const baseUrl = SITE_URL + '/resources';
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
    console.error('Public resources error:', error);
    return NextResponse.json({ error: 'Failed to load resources' }, { status: 500 });
  }
}
