import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { getCurrentUser } from '@/lib/auth';
import { uploadFile, getFileUrl } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 5 * 1024 * 1024;
const MIME_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

/** Upload an image for the signed-in school owner (logo, cover or gallery). */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 });
  }

  let file: File | null = null;
  try {
    const form = await request.formData();
    const raw = form.get('file');
    if (raw instanceof File) file = raw;
  } catch {
    return NextResponse.json({ error: 'Invalid upload' }, { status: 400 });
  }
  if (!file || file.size === 0) return NextResponse.json({ error: 'No file provided' }, { status: 400 });
  if (file.size > MAX_BYTES) return NextResponse.json({ error: 'Image must be 5 MB or smaller' }, { status: 413 });

  const type = (file.type || '').toLowerCase().split(';')[0].trim();
  const ext = MIME_EXT[type] ?? '';
  if (!ext) return NextResponse.json({ error: 'Use PNG, JPEG, WebP or GIF' }, { status: 415 });

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const objectName = `schools/${user.id}/${Date.now()}-${randomUUID().slice(0, 8)}${ext}`;
    await uploadFile(objectName, buffer, buffer.length, type, { kind: 'school-media', owner: user.id });
    return NextResponse.json({ url: getFileUrl(objectName), objectName });
  } catch (e) {
    console.error('School media upload failed:', e);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}