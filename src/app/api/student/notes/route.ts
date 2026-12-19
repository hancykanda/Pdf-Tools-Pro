import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, requireRole, type AppUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function canManage(user: AppUser, authorId: string) {
  return user.role === 'ADMIN' || (user.role === 'TEACHER' && authorId === user.id);
}

/** GET /api/student/notes?level=&subject=&topic=&q= */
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
        { topic: { contains: q } },
        { summary: { contains: q } },
        { content: { contains: q } },
      ];
    }

    const items = await prisma.note.findMany({
      where,
      orderBy: [{ subject: 'asc' }, { topic: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({
      canUpload: user.role === 'ADMIN' || user.role === 'TEACHER',
      items: items.map((item) => ({
        ...item,
        canManage: user.role === 'ADMIN' || item.authorId === user.id,
      })),
    });
  } catch (error) {
    console.error('Notes GET error:', error);
    return NextResponse.json({ error: 'Failed to load notes' }, { status: 500 });
  }
}

/** POST /api/student/notes (teacher/admin). */
export async function POST(request: NextRequest) {
  try {
    const user = await requireRole(['ADMIN', 'TEACHER']);
    const body = await request.json();

    const level = String(body.level ?? '').trim();
    const subject = String(body.subject ?? '').trim();
    const topic = String(body.topic ?? '').trim();
    const title = String(body.title ?? '').trim();
    const summary = String(body.summary ?? '').trim();
    const content = String(body.content ?? '').trim();
    const published = body.published !== false;

    if (!level || !subject || !topic || !title || !content) {
      return NextResponse.json(
        { error: 'Level, subject, topic, title and content are required.' },
        { status: 400 },
      );
    }

    const note = await prisma.note.create({
      data: { level, subject, topic, title, summary: summary || null, content, published, authorId: user.id },
    });
    return NextResponse.json({ note });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to create note';
    return NextResponse.json({ error: message }, { status: /authenticat/i.test(message) ? 401 : 403 });
  }
}

/** PUT /api/student/notes?id= (author or admin). */
export async function PUT(request: NextRequest) {
  try {
    const user = await requireRole(['ADMIN', 'TEACHER']);
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const existing = await prisma.note.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!canManage(user, existing.authorId)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const body = await request.json();
    const data: Record<string, unknown> = {};
    for (const field of ['level', 'subject', 'topic', 'title', 'summary', 'content'] as const) {
      if (typeof body[field] === 'string') data[field] = body[field].trim();
    }
    if (typeof body.published === 'boolean') data.published = body.published;

    const note = await prisma.note.update({ where: { id }, data });
    return NextResponse.json({ note });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to update note';
    return NextResponse.json({ error: message }, { status: /authenticat/i.test(message) ? 401 : 403 });
  }
}

/** DELETE /api/student/notes?id= (author or admin). */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireRole(['ADMIN', 'TEACHER']);
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const existing = await prisma.note.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    if (!canManage(user, existing.authorId)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    await prisma.note.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Failed to delete note';
    return NextResponse.json({ error: message }, { status: /authenticat/i.test(message) ? 401 : 403 });
  }
}
