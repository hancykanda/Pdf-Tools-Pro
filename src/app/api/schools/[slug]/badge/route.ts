import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

const escapeXml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

/** Embeddable SVG badge for a school profile. Used as a backlink asset. */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const school = await prisma.school
    .findUnique({ where: { slug }, select: { name: true, verified: true, published: true } })
    .catch(() => null);

  if (!school || !school.published) {
    return new Response('Not found', { status: 404 });
  }

  const label = school.verified ? 'Verified school' : 'Listed school';
  const name = school.name.length > 26 ? `${school.name.slice(0, 25)}…` : school.name;
  const accent = school.verified ? '#c8a45c' : '#ecd8e1';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="64" viewBox="0 0 260 64" role="img" aria-label="${escapeXml(school.name)} on ZevPdf">
  <rect x="1" y="1" width="258" height="62" rx="12" fill="#2a0a1a" stroke="${accent}" stroke-width="2"/>
  <text x="16" y="26" font-family="Trebuchet MS, Segoe UI, sans-serif" font-size="15" font-weight="700" fill="#c8a45c">ZevPdf</text>
  <text x="16" y="45" font-family="Trebuchet MS, Segoe UI, sans-serif" font-size="11" fill="#ffffff" opacity="0.85">${escapeXml(label)}</text>
  <text x="16" y="58" font-family="Trebuchet MS, Segoe UI, sans-serif" font-size="10" fill="#ffffff" opacity="0.62">${escapeXml(name)}</text>
  ${school.verified ? '<path d="M226 22l4 4 8-9" fill="none" stroke="#c8a45c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' : ''}
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800',
    },
  });
}