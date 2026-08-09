import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { reExtractFromRegion } from '@/lib/examExtract';

export const dynamic = 'force-dynamic';

/** Decode a `data:image/png;base64,...` URL into a Buffer (throws if malformed). */
function dataUrlToBuffer(dataUrl: string): Buffer {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) throw new Error('Invalid image data URL');
  const meta = dataUrl.slice(0, comma);
  if (!/^data:image\/(png|jpeg|jpg);base64$/i.test(meta)) {
    throw new Error('Image must be a base64 PNG or JPEG data URL');
  }
  return Buffer.from(dataUrl.slice(comma + 1), 'base64');
}

export async function POST(request: NextRequest) {
  const ip = clientIp(request);
  if (!(await rateLimit(ip))) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasPremiumAccess(user)) {
    return NextResponse.json({ error: 'Premium subscription required' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const image = body.image as string | undefined;
    const boundaryPx = Number(body.boundaryPx);
    const imageWidth = Number(body.imageWidth);
    const imageHeight = Number(body.imageHeight);

    if (!image || !Number.isFinite(boundaryPx) || !Number.isFinite(imageWidth) || !Number.isFinite(imageHeight)) {
      return NextResponse.json({ error: 'image, boundaryPx, imageWidth, imageHeight are required' }, { status: 400 });
    }

    const buffer = dataUrlToBuffer(image);
    const result = await reExtractFromRegion(buffer, imageWidth, imageHeight, boundaryPx);
    return NextResponse.json(result);
  } catch (error) {
    console.error('[exam-editor] re-extract failed:', error);
    return NextResponse.json({ error: 'Failed to re-extract header' }, { status: 500 });
  }
}
