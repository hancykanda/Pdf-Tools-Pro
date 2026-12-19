import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, requireRole } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { uploadFile, getFileUrl, deleteFile } from '@/lib/storage';
import { rejectOversized } from '@/lib/limit';

export const dynamic = 'force-dynamic';

/** GET /api/student/past-papers?level=&subject=&year= */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const level = searchParams.get('level')?.trim();
    const subject = searchParams.get('subject')?.trim();
    const year = searchParams.get('year')?.trim();

    const where: Record<string, unknown> = {};
    if (level) where.level = level;
    if (subject) where.subject = subject;
    if (year && /^\d{4}$/.test(year)) where.year = Number(year);

    const items = await prisma.pastPaper.findMany({
      where,
      orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({
      canUpload: user.role === 'ADMIN' || user.role === 'TEACHER',
      items: items.map((item) => ({
        ...item,
        paperDownloadUrl: getFileUrl(item.paperUrl),
        markingSchemeDownloadUrl: item.markingSchemeUrl
          ? getFileUrl(item.markingSchemeUrl)
          : null,
        canManage: user.role === 'ADMIN' || item.uploadedBy === user.id,
      })),
    });
  } catch (error) {
    console.error('Past papers GET error:', error);
    return NextResponse.json({ error: 'Failed to load past papers' }, { status: 500 });
  }
}

/** POST /api/student/past-papers (teacher/admin) — multipart upload. */
export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;

  let user;
  try {
    user = await requireRole(['ADMIN', 'TEACHER']);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Forbidden';
    return NextResponse.json({ error: message }, { status: /authenticat/i.test(message) ? 401 : 403 });
  }

  try {
    const form = await request.formData();
    const paper = form.get('paper') as File | null;
    const scheme = form.get('markingScheme') as File | null;
    const level = String(form.get('level') ?? '').trim();
    const subject = String(form.get('subject') ?? '').trim();
    const yearRaw = String(form.get('year') ?? '').trim();
    const title = String(form.get('title') ?? '').trim();

    if (!paper || !level || !subject || !/^\d{4}$/.test(yearRaw)) {
      return NextResponse.json(
        { error: 'Paper file, level, subject and a valid year are required.' },
        { status: 400 },
      );
    }

    const year = Number(yearRaw);
    const paperBuffer = Buffer.from(await paper.arrayBuffer());
    const paperKey = `student/past-papers/${Date.now()}_${paper.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    await uploadFile(paperKey, paperBuffer, paperBuffer.length, paper.type || 'application/pdf', {
      uploadedBy: user.id,
      originalName: paper.name,
    });

    let schemeKey: string | null = null;
    let schemeName: string | null = null;
    let schemeSize: number | null = null;
    if (scheme && scheme.size > 0) {
      const schemeBuffer = Buffer.from(await scheme.arrayBuffer());
      schemeKey = `student/past-papers/${Date.now()}_scheme_${scheme.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      await uploadFile(
        schemeKey,
        schemeBuffer,
        schemeBuffer.length,
        scheme.type || 'application/pdf',
        { uploadedBy: user.id, originalName: scheme.name },
      );
      schemeName = scheme.name;
      schemeSize = schemeBuffer.length;
    }

    const created = await prisma.pastPaper.create({
      data: {
        level,
        subject,
        year,
        title: title || `${subject} ${level} ${year}`,
        paperUrl: paperKey,
        paperFileName: paper.name,
        paperSize: paperBuffer.length,
        markingSchemeUrl: schemeKey,
        markingSchemeFileName: schemeName,
        markingSchemeSize: schemeSize,
        uploadedBy: user.id,
      },
    });

    return NextResponse.json({
      paper: {
        ...created,
        paperDownloadUrl: getFileUrl(created.paperUrl),
        markingSchemeDownloadUrl: created.markingSchemeUrl
          ? getFileUrl(created.markingSchemeUrl)
          : null,
      },
    });
  } catch (error) {
    console.error('Past papers POST error:', error);
    return NextResponse.json({ error: 'Failed to upload past paper' }, { status: 500 });
  }
}

/** DELETE /api/student/past-papers?id= (uploader or admin). */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireRole(['ADMIN', 'TEACHER']);
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const paper = await prisma.pastPaper.findUnique({ where: { id } });
    if (!paper) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (user.role !== 'ADMIN' && paper.uploadedBy !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await deleteFile(paper.paperUrl);
    if (paper.markingSchemeUrl) await deleteFile(paper.markingSchemeUrl);
    await prisma.pastPaper.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to delete';
    return NextResponse.json({ error: message }, { status: /authenticat/i.test(message) ? 401 : 403 });
  }
}
