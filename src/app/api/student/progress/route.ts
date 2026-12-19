import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

type AttemptDetail = {
  questionId?: string;
  text?: string;
  topic?: string;
  subject?: string;
  correct?: boolean;
};

function safeParseDetails(raw: string): AttemptDetail[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/** GET /api/student/progress — aggregated learning stats for the signed-in user. */
export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const [attempts, planItems, counts] = await Promise.all([
      prisma.quizAttempt.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.studyPlanItem.findMany({ where: { userId: user.id } }),
      Promise.all([
        prisma.pastPaper.count(),
        prisma.note.count({ where: { published: true } }),
        prisma.videoLesson.count({ where: { published: true } }),
      ]),
    ]);

    const totalAttempts = attempts.length;
    const totalQuestions = attempts.reduce((sum, a) => sum + a.total, 0);
    const totalCorrect = attempts.reduce((sum, a) => sum + a.correct, 0);
    const averageScore =
      totalAttempts > 0 ? Math.round(attempts.reduce((sum, a) => sum + a.score, 0) / totalAttempts) : 0;

    // Per-subject and per-topic roll-ups.
    const bySubject = new Map<string, { attempts: number; total: number; correct: number }>();
    const byTopic = new Map<string, { subject: string; total: number; correct: number }>();

    for (const attempt of attempts) {
      const s = bySubject.get(attempt.subject) ?? { attempts: 0, total: 0, correct: 0 };
      s.attempts += 1;
      s.total += attempt.total;
      s.correct += attempt.correct;
      bySubject.set(attempt.subject, s);

      for (const detail of safeParseDetails(attempt.details)) {
        const topic = (detail.topic ?? '').trim();
        if (!topic) continue;
        const t = byTopic.get(topic) ?? { subject: detail.subject ?? attempt.subject, total: 0, correct: 0 };
        t.total += 1;
        if (detail.correct) t.correct += 1;
        byTopic.set(topic, t);
      }
    }

    const subjectStats = Array.from(bySubject.entries())
      .map(([subject, v]) => ({
        subject,
        attempts: v.attempts,
        questions: v.total,
        correct: v.correct,
        score: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
      }))
      .sort((a, b) => b.score - a.score);

    const topicStats = Array.from(byTopic.entries())
      .map(([topic, v]) => ({
        topic,
        subject: v.subject,
        questions: v.total,
        correct: v.correct,
        score: v.total > 0 ? Math.round((v.correct / v.total) * 100) : 0,
      }))
      .sort((a, b) => a.score - b.score);

    const weakTopics = topicStats.filter((t) => t.questions >= 2 && t.score < 60).slice(0, 8);
    const strongTopics = topicStats.filter((t) => t.questions >= 2 && t.score >= 80).slice(0, 8);

    const completedPlan = planItems.filter((p) => p.completed).length;
    const now = Date.now();
    const overdue = planItems.filter((p) => !p.completed && p.dueAt.getTime() < now).length;
    const upcoming = planItems.filter((p) => !p.completed && p.dueAt.getTime() >= now).length;

    // Study activity for the last 7 days (quiz attempts per day).
    const days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (6 - i));
      return { date, key: date.toISOString().slice(0, 10), attempts: 0 };
    });
    for (const attempt of attempts) {
      const key = attempt.createdAt.toISOString().slice(0, 10);
      const day = days.find((d) => d.key === key);
      if (day) day.attempts += 1;
    }

    return NextResponse.json({
      summary: {
        totalAttempts,
        totalQuestions,
        totalCorrect,
        averageScore,
        completedPlan,
        openPlanItems: planItems.length - completedPlan,
        overdue,
        upcoming,
        pastPapers: counts[0],
        notes: counts[1],
        videos: counts[2],
      },
      subjectStats,
      weakTopics,
      strongTopics,
      recentAttempts: attempts.slice(0, 8).map((a) => ({
        id: a.id,
        subject: a.subject,
        topic: a.topic,
        score: a.score,
        correct: a.correct,
        total: a.total,
        createdAt: a.createdAt,
      })),
      activity: days.map((d) => ({ day: d.key, attempts: d.attempts })),
    });
  } catch (error) {
    console.error('Progress GET error:', error);
    return NextResponse.json({ error: 'Failed to load progress' }, { status: 500 });
  }
}
