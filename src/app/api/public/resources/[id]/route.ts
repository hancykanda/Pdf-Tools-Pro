import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/** GET /api/public/resources/:id — full resource detail including readable text. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const resource = await prisma.resource.findUnique({
      where: { id },
      select: {
        id: true, title: true, category: true, level: true, subject: true,
        medium: true, fileName: true, fileSize: true, textContent: true, contentHtml: true,
        downloadCount: true, createdAt: true, published: true,
      },
    });
    if (!resource || !resource.published) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(resource);
  } catch (error) {
    console.error('Resource detail error:', error);
    return NextResponse.json({ error: 'Failed to load resource' }, { status: 500 });
  }
}
