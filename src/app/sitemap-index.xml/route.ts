import { prisma } from '@/lib/prisma';
import { SITE_URL } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const revalidate = 3600;

const PER_PAGE = 5000;

/** Sitemap index: the legacy sitemap plus one chunk per 5,000 school profiles. */
export async function GET() {
  const total = await prisma.school.count({ where: { published: true } });
  const parts = Math.max(1, Math.ceil(total / PER_PAGE));
  const entries = [
    `${SITE_URL}/sitemap.xml`,
    ...Array.from({ length: parts }, (_, i) => `${SITE_URL}/sitemap-schools/${i}`),
  ].map((loc) => `  <sitemap><loc>${loc}</loc></sitemap>`).join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</sitemapindex>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
