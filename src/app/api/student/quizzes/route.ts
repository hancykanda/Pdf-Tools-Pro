import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { isAnswerCorrect, parseOptions } from '@/lib/studentQuiz';

export const dynamic = 'force-dynamic';

type QuizQuestion = {
  id: string;
  text: string;
  subject: string;
  topic: string;
  classLevel: string;
  questionType: string;
  points: number;
  options: string[] | null;
};

/**
 * GET /api/student/quizzes
 *   ?facets=1             → subjects / levels / topics available for practice
 *   ?level=&subject=&topic=&count=  → a randomised quiz (answers stripped)
 */
export async function GET(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(request.url);

    if (searchParams.get('facets')) {
      const rows = await prisma.question.findMany({
        where: {
          OR: [{ visibility: 'PUBLIC' }, { userId: user.id }],
        },
        select: { subject: true, classLevel: true, topic: true },
        distinct: ['subject', 'classLevel', 'topic'],
      });

      const unique = (values: (string | null)[]) =>
        Array.from(new Set(values.map((v) => v?.trim()).filter(Boolean) as string[])).sort((a, b) =>
          a.localeCompare(b),
        );

      return NextResponse.json({
        subjects: unique(rows.map((r) => r.subject)),
        levels: unique(rows.map((r) => r.classLevel)),
        topics: unique(rows.map((r) => r.topic)),
      });
    }

    const level = searchParams.get('level')?.trim();
    const subject = searchParams.get('subject')?.trim();
    const topic = searchParams.get('topic')?.trim();
    const count = Math.min(Math.max(Number(searchParams.get('count') ?? 10) || 10, 1), 50);

    const where: Record<string, unknown> = {
      OR: [{ visibility: 'PUBLIC' }, { userId: user.id }],
    };
    if (level) where.classLevel = level;
    if (subject) where.subject = subject;
    if (topic) where.topic = topic;

    const pool = await prisma.question.findMany({
      where,
      select: {
        id: true,
        text: true,
        subject: true,
        topic: true,
        classLevel: true,
        questionType: true,
        points: true,
        options: true,
      },
    });

    if (pool.length === 0) {
      return NextResponse.json({ questions: [], message: 'No questions available for this selection.' });
    }

    // Fisher–Yates shuffle so each attempt is different.
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const questions: QuizQuestion[] = shuffled.slice(0, count).map((q) => ({
      id: q.id,
      text: q.text,
      subject: q.subject,
      topic: q.topic,
      classLevel: q.classLevel,
      questionType: q.questionType,
      points: q.points,
      options: parseOptions(q.options).length > 0 ? parseOptions(q.options) : null,
    }));

    return NextResponse.json({ questions });
  } catch (error) {
    console.error('Quiz GET error:', error);
    return NextResponse.json({ error: 'Failed to load quiz' }, { status: 500 });
  }
}

/**
 * POST /api/student/quizzes
 * Body: { level, subject, topic, answers: { [questionId]: string } }
 * Marks the attempt server-side and records it for weak-topic tracking.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await request.json();
    const answers = (body.answers ?? {}) as Record<string, string>;
    const ids = Object.keys(answers);
    if (ids.length === 0) {
      return NextResponse.json({ error: 'No answers submitted.' }, { status: 400 });
    }

    const questions = await prisma.question.findMany({
      where: {
        id: { in: ids },
        OR: [{ visibility: 'PUBLIC' }, { userId: user.id }],
      },
      select: {
        id: true,
        text: true,
        subject: true,
        topic: true,
        classLevel: true,
        answer: true,
        options: true,
      },
    });

    const results = questions.map((q) => {
      const options = parseOptions(q.options);
      const selected = answers[q.id] ?? '';
      return {
        questionId: q.id,
        text: q.text,
        topic: q.topic,
        subject: q.subject,
        classLevel: q.classLevel,
        correct: isAnswerCorrect(selected, q.answer, options),
        selected,
        answer: (q.answer ?? '').trim(),
      };
    });

    const total = results.length;
    const correct = results.filter((r) => r.correct).length;
    const score = total > 0 ? Math.round((correct / total) * 100) : 0;
    const subject = String(body.subject ?? results[0]?.subject ?? '').trim() || 'General';
    const level = String(body.level ?? results[0]?.classLevel ?? '').trim() || 'General';
    const topic = String(body.topic ?? '').trim() || null;

    await prisma.quizAttempt.create({
      data: {
        userId: user.id,
        level,
        subject,
        topic,
        total,
        correct,
        score,
        details: JSON.stringify(results),
      },
    });

    return NextResponse.json({ total, correct, score, results });
  } catch (error) {
    console.error('Quiz POST error:', error);
    return NextResponse.json({ error: 'Failed to submit quiz' }, { status: 500 });
  }
}
