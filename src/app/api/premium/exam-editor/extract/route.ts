import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { extractExamHeader } from '@/lib/examExtract';

export const dynamic = 'force-dynamic';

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

    const buffer = Buffer.from(await file.arrayBuffer());
    const result = await extractExamHeader(buffer);
    return NextResponse.json(result);
  } catch (error) {
    console.error('[exam-editor] extract failed:', error);
    return NextResponse.json({ error: 'Failed to extract exam header' }, { status: 500 });
  }
}
