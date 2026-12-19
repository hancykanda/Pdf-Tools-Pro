import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getFileUrl } from '@/lib/storage';

export const dynamic = 'force-dynamic';

/** GET /api/public/resources/download?id=<resourceId> */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing resource id' }, { status: 400 });
  try {
    const resource = await prisma.resource.findUnique({ where: { id } });
    if (!resource || !resource.published) return NextResponse.json({ error: 'Resource not found' }, { status: 404 });
    await prisma.resource.update({ where: { id }, data: { downloadCount: { increment: 1 } } }).catch(() => {});
    const url = getFileUrl(resource.fileUrl);
    return NextResponse.redirect(`${url}${url.includes('?') ? '&' : '?'}filename=${encodeURIComponent(resource.fileName)}`);
  } catch (error) {
    console.error('Resource download error:', error);
    return NextResponse.json({ error: 'Download failed' }, { status: 500 });
  }
}
