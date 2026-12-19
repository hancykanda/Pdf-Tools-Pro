import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getFileUrl } from '@/lib/storage';
import { consumeDownload } from '@/lib/pastPaperQuota';

export const dynamic = 'force-dynamic';

/**
 * GET /api/public/past-papers/download?id=<paperId>&file=paper|scheme
 *
 * Enforces the caller's daily quota, increments the paper's download counter,
 * then redirects to the object storage URL for the actual file download.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const file = searchParams.get('file') === 'scheme' ? 'scheme' : 'paper';

  if (!id) {
    return NextResponse.json({ error: 'Missing paper id' }, { status: 400 });
  }

  try {
    const paper = await prisma.pastPaper.findUnique({ where: { id } });
    if (!paper) return NextResponse.json({ error: 'Past paper not found' }, { status: 404 });

    const key = file === 'scheme' ? paper.markingSchemeUrl : paper.paperUrl;
    if (!key) return NextResponse.json({ error: 'File not available' }, { status: 404 });

    const quota = await consumeDownload();
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: quota.isGuest
            ? 'Daily download limit reached (5 per day). Sign in for 10 per day or upgrade your plan.'
            : 'Daily download limit reached for your plan. Please try again tomorrow.',
          quota,
        },
        { status: 429 },
      );
    }

    // Best-effort popularity counter — never fail a download because of it.
    await prisma.pastPaper
      .update({ where: { id }, data: { downloadCount: { increment: 1 } } })
      .catch(() => {});

    const url = getFileUrl(key);
    const filename = (file === 'scheme' ? paper.markingSchemeFileName : paper.paperFileName) || 'past-paper.pdf';
    // A 302 to storage keeps the download fast; Content-Disposition on the R2
    // object may not be set, so pass a friendly filename through the query
    // where supported and fall back to the stored name.
    return NextResponse.redirect(`${url}${url.includes('?') ? '&' : '?'}filename=${encodeURIComponent(filename)}`);
  } catch (error) {
    console.error('Past paper download error:', error);
    return NextResponse.json({ error: 'Download failed' }, { status: 500 });
  }
}

/** HEAD /api/public/past-papers/download — check quota without consuming it. */
export async function HEAD(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing paper id' }, { status: 400 });
  try {
    const paper = await prisma.pastPaper.findUnique({ where: { id }, select: { id: true } });
    if (!paper) return NextResponse.json({ error: 'Past paper not found' }, { status: 404 });
    const { getQuota } = await import('@/lib/pastPaperQuota');
    const quota = await getQuota();
    if (quota.remaining <= 0) {
      return NextResponse.json(
        {
          error: quota.isGuest
            ? 'Daily download limit reached (5 per day). Sign in for 10 per day or upgrade your plan.'
            : 'Daily download limit reached for your plan. Please try again tomorrow.',
          quota,
        },
        { status: 429 },
      );
    }
    return new NextResponse(null, { status: 200 });
  } catch (error) {
    console.error('Past paper quota check error:', error);
    return NextResponse.json({ error: 'Check failed' }, { status: 500 });
  }
}
