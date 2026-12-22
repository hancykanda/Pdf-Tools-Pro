import { NextRequest } from 'next/server';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimitN } from '@/lib/ratelimit';
import { COUNTRY_CONFIG, type CvCountry } from '@/lib/cv/countries';
import { cvIsPremium } from '@/lib/cv/premium';
import { buildDocx } from '@/lib/cv-templates/docx';
import type { CvPaper } from '@/lib/cv-templates/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_HTML_BYTES = 2 * 1024 * 1024;
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

function safeFilename(name: unknown): string {
  const base = typeof name === 'string' ? name : 'cv';
  const cleaned = base.replace(/\.[a-z0-9]+$/i, '').replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-');
  return (cleaned || 'cv').slice(0, 80);
}

export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;
  const ip = clientIp(request);
  if (!(await rateLimitN(`cv-render-docx:${ip}`, 20, 60_000))) {
    return Response.json({ error: 'Too many requests' }, { status: 429 });
  }

  // Premium-only export (subscription or admin, per cvIsPremium).
  if (!(await cvIsPremium())) {
    return Response.json({ error: 'Premium required' }, { status: 403 });
  }

  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body || typeof body.html !== 'string' || !body.html.trim()) {
      return Response.json({ error: 'A non-empty "html" field is required.' }, { status: 400 });
    }
    if (body.html.length > MAX_HTML_BYTES) {
      return Response.json({ error: 'CV document is too large (max 2 MB of HTML).' }, { status: 413 });
    }

    const country = typeof body.country === 'string' ? body.country.toLowerCase() : undefined;
    const configured = country
      ? String(COUNTRY_CONFIG[country as CvCountry]?.paper ?? 'a4').toLowerCase()
      : 'a4';
    const paper: CvPaper = configured === 'letter' ? 'letter' : 'a4';

    const buffer = await buildDocx(body.html, paper);
    const filename = safeFilename(body.filename);

    return new Response(new Uint8Array(buffer), {
      status: 200,
      headers: {
        'Content-Type': DOCX_MIME,
        'Content-Disposition': `attachment; filename="${filename}.docx"`,
        'Content-Length': String(buffer.length),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('CV render-docx error:', error);
    return Response.json({ error: 'Failed to build the DOCX file.' }, { status: 500 });
  }
}