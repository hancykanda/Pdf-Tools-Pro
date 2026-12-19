import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * Returns the classes and subjects available in the question bank, scoped to
 * the questions the current user can use (public + their own).
 *
 * - `classes` is always the full distinct list.
 * - `subjects` is narrowed to `?classLevel=` when provided.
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

    const classLevel = request.nextUrl.searchParams.get('classLevel')?.trim() ?? '';
    const baseWhere = { OR: [{ visibility: 'PUBLIC' as const }, { userId: user.id }] };

    const [classRows, subjectRows] = await Promise.all([
      prisma.question.groupBy({
        by: ['classLevel'],
        where: baseWhere,
        orderBy: { classLevel: 'asc' },
      }),
      prisma.question.groupBy({
        by: ['subject'],
        where: classLevel ? { ...baseWhere, classLevel } : baseWhere,
        orderBy: { subject: 'asc' },
      }),
    ]);

    const classes = classRows
      .map((row) => row.classLevel?.trim())
      .filter((value): value is string => Boolean(value));
    const subjects = subjectRows
      .map((row) => row.subject?.trim())
      .filter((value): value is string => Boolean(value));

    return NextResponse.json({ classes, subjects });
  } catch (error) {
    console.error('Exam generator options error:', error);
    return NextResponse.json({ error: 'Failed to load classes' }, { status: 500 });
  }
}
