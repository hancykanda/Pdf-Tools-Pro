import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { extractQuestionsFromPdf } from '@/lib/questionExtract';

export const dynamic = 'force-dynamic';
export const maxDuration = 300;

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
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'PDF file is required' }, { status: 400 });

    const isPdf =
      file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return NextResponse.json({ error: 'Only PDF files are supported' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (buffer.length === 0) {
      return NextResponse.json({ error: 'The uploaded file is empty' }, { status: 400 });
    }

    const result = await extractQuestionsFromPdf(buffer);
    return NextResponse.json(result);
  } catch (error) {
    console.error('[question-extract] failed:', error);
    const message =
      error instanceof Error ? error.message : 'Failed to extract questions from this PDF';
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
