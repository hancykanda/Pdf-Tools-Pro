import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

// Trending posts for the floating widget. Fetched client-side on mount because
// public pages are prerendered statically — a DB-backed value baked at build
// time would go stale (and can bake empty if the pool is busy during build).
export async function GET() {
  try {
    const posts = await prisma.seoArticle.findMany({
      where: { status: 'PUBLISHED' },
      orderBy: [{ views: 'desc' }, { publishedAt: 'desc' }],
      take: 5,
      select: { slug: true, title: true },
    });
    return NextResponse.json(
      posts.map((a) => ({ title: a.title, href: `/learn/${a.slug}` })),
      { headers: { 'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800' } },
    );
  } catch {
    return NextResponse.json([], { headers: { 'Cache-Control': 'no-store' } });
  }
}
