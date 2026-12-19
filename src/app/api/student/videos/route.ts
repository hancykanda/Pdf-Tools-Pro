import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, requireRole, type AppUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { uploadFile, getFileUrl, deleteFile } from '@/lib/storage';
import { rejectOversized } from '@/lib/limit';

export const dynamic = 'force-dynamic';

function canManage(user: AppUser, uploaderId: string) {
  return user.role === 'ADMIN' || (user.role === 'TEACHER' && uploaderId === user.id);
}

/** GET /api/student/videos?level=&subject=&topic=&q= */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const level = searchParams.get('level')?.trim();
    const subject = searchParams.get('subject')?.trim();
    const topic = searchParams.get('topic')?.trim();
    const q = searchParams.get('q')?.trim();

    const where: Record<string, unknown> = { published: true };
    if (level) where.level = level;
    if (subject) where.subject = subject;
    if (topic) where.topic = topic;
    if (q) {
      where.OR = [
        { title: { contains: q } },
        { description: { contains: q } },
        { topic: { contains: q } },
      ];
    }

    const items = await prisma.videoLesson.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }],
    });

    return NextResponse.json({
      items: items.map((item) => ({
        ...item,
        videoSrc: getFileUrl(item.videoUrl),
        canManage: canManage(user, item.uploaderId),
      })),
    });
  } catch (error) {
    console.error('Videos GET error:', error);
    return NextResponse.json({ error: 'Failed to load videos' }, { status: 500 });
  }
}

/** POST /api/student/videos (teacher/admin) — multipart upload. */
export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;

  let user: AppUser;
  try {
    user = await requireRole(['ADMIN', 'TEACHER']);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Forbidden';
    return NextResponse.json({ error: message }, { status: /authenticat/i.test(message) ? 401 : 403 });
  }

  try {
    const form = await request.formData();
    const video = form.get('video') as File | null;
    const title = String(form.get('title') ?? '').trim();
    const subject = String(form.get('subject') ?? '').trim();
    const level = String(form.get('level') ?? '').trim();
    const topic = String(form.get('topic') ?? '').trim();
    const description = String(form.get('description') ?? '').trim();

    if (!video || !title || !subject || !level) {
      return NextResponse.json(
        { error: 'Video file, title, subject and level are required.' },
        { status: 400 },
      );
    }
    if (!video.type.startsWith('video/')) {
      return NextResponse.json({ error: 'Please upload a video file.' }, { status: 400 });
    }

    const buffer = Buffer.from(await video.arrayBuffer());
    const key = `student/videos/${Date.now()}_${video.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
    await uploadFile(key, buffer, buffer.length, video.type, {
      uploadedBy: user.id,
      originalName: video.name,
    });

    const created = await prisma.videoLesson.create({
      data: {
        title,
        subject,
        level,
        topic: topic || null,
        description: description || null,
        videoUrl: key,
        fileName: video.name,
        fileSize: buffer.length,
        mimeType: video.type,
        uploaderId: user.id,
      },
    });

    return NextResponse.json({
      video: { ...created, videoSrc: getFileUrl(created.videoUrl), canManage: true },
    });
  } catch (error) {
    console.error('Videos POST error:', error);
    const message = error instanceof Error ? error.message : 'Failed to upload video';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/** PATCH /api/student/videos?id= — bump view count. */
export async function PATCH(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    await prisma.videoLesson.update({ where: { id }, data: { views: { increment: 1 } } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to update view count' }, { status: 500 });
  }
}

/** DELETE /api/student/videos?id= (uploader or admin). */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireRole(['ADMIN', 'TEACHER']);
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const video = await prisma.videoLesson.findUnique({ where: { id } });
    if (!video) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!canManage(user, video.uploaderId)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await deleteFile(video.videoUrl);
    await prisma.videoLesson.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to delete video';
    return NextResponse.json({ error: message }, { status: /authenticat/i.test(message) ? 401 : 403 });
  }
}
