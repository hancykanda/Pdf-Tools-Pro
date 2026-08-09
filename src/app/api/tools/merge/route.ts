import { NextRequest } from 'next/server';
import { mergePDFs, toDataUrl } from '@/lib/pdfUtils';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimit } from '@/lib/ratelimit';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const tooBig = await rejectOversized(request);
  if (tooBig) return tooBig;
  const ip = clientIp(request);
  if (!(await rateLimit(ip))) {
    return Response.json({ error: 'Too many requests' }, { status: 429 });
  }

  try {
    const body = await request.json();
    const { files } = body;

    if (!files || !Array.isArray(files) || files.length < 2) {
      return Response.json({ error: 'At least 2 PDF files are required' }, { status: 400 });
    }

    const bytes = await mergePDFs(files);
    const dataUrl = toDataUrl(bytes, 'application/pdf');

    return Response.json({ dataUrl, filename: 'merged.pdf' });
  } catch (error) {
    console.error('Merge error:', error);
    return Response.json({ error: 'Failed to merge PDFs' }, { status: 500 });
  }
}