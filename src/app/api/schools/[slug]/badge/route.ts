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

  const verified = school.verified;
  const name = school.name.length > 24 ? `${school.name.slice(0, 23)}…` : school.name;
  const subtitle = verified ? 'Verified on ZevPdf' : 'Listed on ZevPdf';

  const circleFill = verified ? '#c8a45c' : '#f1e3ea';
  const checkStroke = verified ? '#2a0a1a' : '#5c0632';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="76" viewBox="0 0 320 76" role="img" aria-label="${escapeXml(school.name)} — ${escapeXml(subtitle)}">
  <title>${escapeXml(school.name)} — ${escapeXml(subtitle)}</title>
  <rect x="1" y="1" width="318" height="74" rx="14" fill="#fffdf8" stroke="#5c0632" stroke-opacity="0.14" stroke-width="1.5"/>
  <circle cx="38" cy="38" r="20" fill="${circleFill}"/>
  <path d="M29 38.5l6 6 13 -15" fill="none" stroke="${checkStroke}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="70" y="36" font-family="'DM Sans','Segoe UI',system-ui,-apple-system,sans-serif" font-size="14.5" font-weight="700" fill="#2a0a1a">${escapeXml(name)}</text>
  <text x="70" y="55" font-family="'DM Sans','Segoe UI',system-ui,-apple-system,sans-serif" font-size="10.5" font-weight="700" letter-spacing="0.9" fill="#8a6b7b">${escapeXml(subtitle.toUpperCase())}</text>
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400, s-maxage=604800',
    },
  });
}