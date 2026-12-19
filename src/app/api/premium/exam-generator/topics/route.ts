import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * Returns the distinct topics available in the question bank for a subject
 * (optionally narrowed to a class), scoped to the questions the current user
 * can use (public + their own). Used by the Exam Generator topic picker.
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!hasPremiumAccess(user)) {
      return NextResponse.json({ error: 'Premium subscription required' }, { status: 403 });
    }

    const subject = request.nextUrl.searchParams.get('subject')?.trim() ?? '';
    const classLevel = request.nextUrl.searchParams.get('classLevel')?.trim() ?? '';
    if (!subject) {
      return NextResponse.json({ topics: [] });
    }

    const rows = await prisma.question.groupBy({
      by: ['topic'],
      where: {
        OR: [{ visibility: 'PUBLIC' }, { userId: user.id }],
        subject,
        ...(classLevel ? { classLevel } : {}),
      },
      orderBy: { topic: 'asc' },
    });

    const topics = rows
      .map((row) => row.topic?.trim())
      .filter((topic): topic is string => Boolean(topic));

    return NextResponse.json({ topics });
  } catch (error) {
    console.error('Exam generator topics error:', error);
    return NextResponse.json({ error: 'Failed to load topics' }, { status: 500 });
  }
}
