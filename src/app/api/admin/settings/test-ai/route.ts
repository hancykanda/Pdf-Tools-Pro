import { NextRequest, NextResponse } from 'next/server';
import { requireRole } from '@/lib/auth';
import { getGeminiApiKey, getGroqApiKey, getGeminiEnabled, getGroqEnabled } from '@/lib/settings';
import { generateWithGemini } from '@/lib/gemini';
import { generateWithGroq, GROQ_MODEL } from '@/lib/groq';

export const dynamic = 'force-dynamic';

/**
 * Probe a configured provider with a tiny request to confirm the key works.
 * Admin-only. Never returns the key — only success/failure + a message.
 */
export async function POST(request: NextRequest) {
  try {
    await requireRole(['ADMIN']);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Forbidden';
    const status = /authenticat/i.test(msg) ? 401 : 403;
    return NextResponse.json({ error: msg }, { status });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const provider = body.provider;

    if (provider === 'gemini') {
      if (!(await getGeminiEnabled())) {
        return NextResponse.json({ ok: false, message: 'Gemini is disabled in admin settings.' });
      }
      const key = (await getGeminiApiKey()).trim();
      if (!key) return NextResponse.json({ ok: false, message: 'No Gemini API key configured.' });
      await generateWithGemini('Reply with the single word: pong', undefined, 'gemini-3.1-flash-lite');
      return NextResponse.json({ ok: true, message: 'Gemini connection successful.' });
    }

    if (provider === 'groq') {
      if (!(await getGroqEnabled())) {
        return NextResponse.json({ ok: false, message: 'Groq is disabled in admin settings.' });
      }
      const key = (await getGroqApiKey()).trim();
      if (!key) return NextResponse.json({ ok: false, message: 'No Groq API key configured.' });
      await generateWithGroq('Reply with the single word: pong', { model: GROQ_MODEL, temperature: 0 });
      return NextResponse.json({ ok: true, message: 'Groq connection successful.' });
    }

    return NextResponse.json({ ok: false, message: 'Unknown provider.' }, { status: 400 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Request failed';
    return NextResponse.json({ ok: false, message });
  }
}
