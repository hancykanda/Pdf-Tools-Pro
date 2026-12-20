import { prisma } from '@/lib/prisma';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

const PER_PAGE = 5000;

/** Chunked school sitemap — keeps each response well under Google's 50k URL limit. */
export async function GET(_req: Request, { params }: { params: Promise<{ part: string }> }) {
  const { part: raw } = await params;
  const part = Math.max(0, Number(raw) || 0);
  const schools = await prisma.school.findMany({
    where: { published: true },
    select: { slug: true, updatedAt: true },
    orderBy: { slug: 'asc' },
    skip: part * PER_PAGE,
    take: PER_PAGE,
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    schools.map((s) =>
      `  <url><loc>${SITE_URL}/schools/school/${s.slug}</loc>` +
      `<lastmod>${s.updatedAt.toISOString()}</lastmod><changefreq>monthly</changefreq><priority>0.6</priority></url>`,
    ).join('\n') + '\n</urlset>\n';
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
