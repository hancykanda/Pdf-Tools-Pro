import { NextRequest } from 'next/server';
import { extractPdfText } from '@/lib/pdfText';
import { generateWithGemini } from '@/lib/gemini';
import { rejectOversized } from '@/lib/limit';
import { rateLimit } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;
  const ip = request.headers.get('x-forwarded-for') ?? 'anon';
  if (!(await rateLimit(ip))) {
    return Response.json({ error: 'Too many requests' }, { status: 429 });
  }

  try {
    const body = await request.json();
    const { pdfBase64, targetLanguage = 'English' } = body;

    if (!pdfBase64) {
      return Response.json({ error: 'PDF file is required' }, { status: 400 });
    }

    const cleanBase64 = pdfBase64.split(',')[1] || pdfBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    const text = (await extractPdfText(buffer)) || 'No text could be extracted from this PDF.';

    if (text === 'No text could be extracted from this PDF.') {
      return Response.json({ translatedText: text });
    }

    try {
      const translatedText = await generateWithGemini(
        `Translate the following PDF content to ${targetLanguage}. Preserve the original formatting and structure as much as possible:\n\n${text}`
      );
      return Response.json({ translatedText, targetLanguage });
    } catch (geminiError) {
      console.error('Gemini error:', geminiError);
      return Response.json({
        translatedText: text,
        warning: `AI translation to ${targetLanguage} is currently unavailable. Showing extracted text instead.`,
      });
    }
  } catch (error) {
    console.error('Translate PDF error:', error);
    return Response.json({ error: 'Failed to translate PDF' }, { status: 500 });
  }
}
