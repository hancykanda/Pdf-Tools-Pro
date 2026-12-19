import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { requireRole } from '@/lib/auth';
import { uploadFile, getFileUrl } from '@/lib/storage';

export const dynamic = 'force-dynamic';

/** Max logo size accepted from the admin (2 MB). */
const MAX_BYTES = 2 * 1024 * 1024;

/**
 * SVG is intentionally excluded: it is served from our own origin and can
 * carry embedded scripts, which would be stored XSS if rendered directly.
 */
const MIME_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export async function POST(request: NextRequest) {
  try {
    await requireRole(['ADMIN']);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Forbidden';
    const status = /authenticat/i.test(msg) ? 401 : 403;
    return NextResponse.json({ error: msg }, { status });
  }

  let file: File | null = null;
  try {
    const form = await request.formData();
    const raw = form.get('file');
    if (raw instanceof File) file = raw;
  } catch {
    return NextResponse.json({ error: 'Invalid upload' }, { status: 400 });
  }

  if (!file) {
    return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: 'File is empty' }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: `Logo must be ${Math.floor(MAX_BYTES / (1024 * 1024))} MB or smaller` },
      { status: 413 },
    );
  }

  const type = (file.type || '').toLowerCase().split(';')[0].trim();
  const ext = MIME_EXT[type] ?? (path.extname(file.name || '').toLowerCase() || '');
  if (!MIME_EXT[type]) {
    return NextResponse.json(
      { error: 'Unsupported image type. Use PNG, JPEG, WebP or GIF.' },
      { status: 415 },
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const objectName = `branding/logo-${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
    await uploadFile(objectName, buffer, buffer.length, type, { kind: 'site-logo' });
    return NextResponse.json({ url: getFileUrl(objectName), objectName });
  } catch (e) {
    console.error('Logo upload failed:', e);
    return NextResponse.json({ error: 'Logo upload failed' }, { status: 500 });
  }
}
