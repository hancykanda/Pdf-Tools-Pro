import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimit } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

const MAX_BULK_ITEMS = 200;
const QUESTION_TYPES = new Set(['Multiple Choice', 'True/False', 'Short Answer', 'Essay']);

type IncomingItem = {
  text?: unknown;
  subject?: unknown;
  topic?: unknown;
  classLevel?: unknown;
  questionType?: unknown;
  points?: unknown;
  visibility?: unknown;
  options?: unknown;
  answer?: unknown;
};

function str(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

/** Options arrive either as an array or as pre-stringified JSON. */
function normaliseOptions(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? JSON.stringify(parsed.map(String)) : null;
    } catch {
      return null;
    }
  }
  if (Array.isArray(value)) {
    const options = value.map((o) => String(o).trim()).filter(Boolean);
    return options.length > 0 ? JSON.stringify(options) : null;
  }
  return null;
}

export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;
  const ip = clientIp(request);
  if (!(await rateLimit(ip))) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
  }

  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!hasPremiumAccess(user)) {
    return NextResponse.json({ error: 'Premium subscription required' }, { status: 403 });
  }

  try {
    const body = (await request.json()) as { items?: unknown };
    const items = Array.isArray(body.items) ? (body.items as IncomingItem[]) : [];
    if (items.length === 0) {
      return NextResponse.json({ error: 'No questions were provided' }, { status: 400 });
    }
    if (items.length > MAX_BULK_ITEMS) {
      return NextResponse.json(
        { error: `Too many questions in one import (maximum ${MAX_BULK_ITEMS}).` },
        { status: 400 },
      );
    }

    const rows: {
      userId: string;
      text: string;
      subject: string;
      topic: string;
      classLevel: string;
      questionType: string;
      points: number;
      visibility: 'PUBLIC' | 'PRIVATE';
      options: string | null;
      answer: string;
    }[] = [];

    for (let i = 0; i < items.length; i++) {
      const item = items[i] ?? {};
      const text = str(item.text);
      if (!text) {
        return NextResponse.json(
          { error: `Question ${i + 1} is missing its text.` },
          { status: 400 },
        );
      }

      // These are normally detected from the exam. Fall back to neutral
      // values instead of forcing the user to fill them in.
      const subject = str(item.subject) || 'General';
      const topic = str(item.topic) || 'General';
      const classLevel = str(item.classLevel) || 'Unspecified';

      const type = str(item.questionType);
      const points = Number(item.points);
      rows.push({
        userId: user.id,
        text,
        subject,
        topic,
        classLevel,
        questionType: QUESTION_TYPES.has(type) ? type : 'Multiple Choice',
        points: Number.isFinite(points) && points > 0 && points <= 100 ? Math.round(points) : 5,
        visibility: item.visibility === 'PUBLIC' ? 'PUBLIC' : 'PRIVATE',
        options: normaliseOptions(item.options),
        answer: str(item.answer),
      });
    }

    const created = await prisma.$transaction(
      rows.map((data) => prisma.question.create({ data })),
    );

    return NextResponse.json({ items: created, total: created.length });
  } catch (error) {
    console.error('Questions bulk import error:', error);
    return NextResponse.json({ error: 'Failed to save imported questions' }, { status: 500 });
  }
}
