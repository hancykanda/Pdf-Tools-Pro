import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function parseDate(value: unknown, fallback?: Date): Date | null {
  if (typeof value !== 'string' || !value.trim()) return fallback ?? null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** GET /api/student/study-plan — all items for the signed-in user. */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const items = await prisma.studyPlanItem.findMany({
      where: { userId: user.id },
      orderBy: [{ completed: 'asc' }, { dueAt: 'asc' }],
    });

    return NextResponse.json({ items });
  } catch (error) {
    console.error('Study plan GET error:', error);
    return NextResponse.json({ error: 'Failed to load study plan' }, { status: 500 });
  }
}

/** POST /api/student/study-plan */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const title = String(body.title ?? '').trim();
    const dueAt = parseDate(body.dueAt);
    if (!title || !dueAt) {
      return NextResponse.json({ error: 'Title and due date are required.' }, { status: 400 });
    }

    const item = await prisma.studyPlanItem.create({
      data: {
        userId: user.id,
        title,
        subject: String(body.subject ?? '').trim() || null,
        topic: String(body.topic ?? '').trim() || null,
        notes: String(body.notes ?? '').trim() || null,
        dueAt,
        remindAt: parseDate(body.remindAt),
      },
    });

    return NextResponse.json({ item });
  } catch (error) {
    console.error('Study plan POST error:', error);
    return NextResponse.json({ error: 'Failed to create study item' }, { status: 500 });
  }
}

/** PUT /api/student/study-plan?id= */
export async function PUT(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const existing = await prisma.studyPlanItem.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const body = await request.json();
    const data: Record<string, unknown> = {};
    if (typeof body.title === 'string') data.title = body.title.trim();
    if (typeof body.subject === 'string') data.subject = body.subject.trim() || null;
    if (typeof body.topic === 'string') data.topic = body.topic.trim() || null;
    if (typeof body.notes === 'string') data.notes = body.notes.trim() || null;
    if (body.dueAt !== undefined) {
      const dueAt = parseDate(body.dueAt);
      if (dueAt) data.dueAt = dueAt;
    }
    if (body.remindAt !== undefined) {
      data.remindAt = parseDate(body.remindAt);
    }
    if (typeof body.completed === 'boolean') data.completed = body.completed;

    const item = await prisma.studyPlanItem.update({ where: { id }, data });
    return NextResponse.json({ item });
  } catch (error) {
    console.error('Study plan PUT error:', error);
    return NextResponse.json({ error: 'Failed to update study item' }, { status: 500 });
  }
}

/** DELETE /api/student/study-plan?id= */
export async function DELETE(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const existing = await prisma.studyPlanItem.findUnique({ where: { id } });
    if (!existing || existing.userId !== user.id) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    await prisma.studyPlanItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('Study plan DELETE error:', error);
    return NextResponse.json({ error: 'Failed to delete study item' }, { status: 500 });
  }
}
