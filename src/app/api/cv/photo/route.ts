import { NextRequest } from 'next/server';
import sharp from 'sharp';
import { COUNTRY_CONFIG, isCvCountry, type CvCountry } from '@/lib/cv/countries';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimitN } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB upload cap
const TARGET_DPI = 300;
const JPEG_QUALITY = 90;

/** Derive a pixel edge from millimetres at 300 DPI (portal/print standard). */
function mmToPx(mm: number): number {
  return Math.round((mm / 25.4) * TARGET_DPI);
}

export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;
  const ip = clientIp(request);
  // Lighter than the global tool cap: photo resizing should be bursty-proof,
  // not Redis-strict. Fail-open helper (rateLimitN never blocks on Redis down).
  if (!(await rateLimitN(`cvphoto:${ip}`, 12, 60_000))) {
    return Response.json({ error: 'Too many requests — please wait a minute.' }, { status: 429 });
  }

  try {
    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return Response.json({ error: 'Send the photo as multipart/form-data' }, { status: 400 });
    }

    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return Response.json({ error: 'An image file is required' }, { status: 400 });
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return Response.json({ error: 'The image is larger than 10 MB' }, { status: 400 });
    }
    // Cheap pre-check; sharp metadata below is the real MIME validation.
    if (file.type && !file.type.startsWith('image/')) {
      return Response.json({ error: 'Only image files (JPG, PNG, WEBP) are supported' }, { status: 400 });
    }

    const rawCountry = String(formData.get('country') ?? '').toLowerCase();
    if (!isCvCountry(rawCountry)) {
      return Response.json({ error: `Unknown country "${rawCountry || '(none)'}"` }, { status: 400 });
    }
    const country: CvCountry = rawCountry;
    const photoSize = COUNTRY_CONFIG[country].photoSize;
    const width = photoSize.widthPx || mmToPx(photoSize.widthMm);
    const height = photoSize.heightPx || mmToPx(photoSize.heightMm);
    if (!width || !height) {
      return Response.json({ error: 'No photo size is configured for this country' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Sharp decodes the real bytes — an extension or declared MIME that lies
    // still fails here with a parse error.
    const meta = await sharp(buffer)
      .metadata()
      .catch(() => null);
    if (!meta || !meta.format || !meta.width || !meta.height) {
      return Response.json(
        { error: 'The file could not be read as a supported image (JPG, PNG or WEBP)' },
        { status: 400 },
      );
    }

    let pipeline = sharp(buffer)
      .rotate() // apply EXIF orientation first so the crop is upright
      .resize({ width, height, fit: 'cover', position: 'attention' });

    // Countries whose standard demands a white backdrop: composite onto pure
    // white (also removes transparency from PNGs).
    if (/white/i.test(photoSize.background ?? '')) {
      pipeline = pipeline.flatten({ background: '#ffffff' });
    }

    const out = await pipeline.jpeg({ quality: JPEG_QUALITY }).toBuffer();

    return new Response(new Uint8Array(out), {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Content-Disposition': `attachment; filename="passport-photo-${country}.jpg"`,
        'Content-Length': String(out.length),
        'X-Photo-Width': String(width),
        'X-Photo-Height': String(height),
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('CV photo resize error:', error);
    return Response.json({ error: 'Failed to resize the photo — please try another image.' }, { status: 500 });
  }
}
