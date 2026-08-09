import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';
import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { renderHeader, type LogoInput } from '@/lib/examLayout';
import { getLayout, type HeaderFieldValues } from '@/lib/examLayouts.shared';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

function isPng(buf: Buffer) {
  return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
}
function isJpg(buf: Buffer) {
  return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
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
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const logoFile = formData.get('logo') as File | null;
    const layout = (formData.get('layout') as string) || 'no-logo';
    const fieldsRaw = formData.get('fields') as string | null;
    const headerHeightPoints = Number(formData.get('headerHeightPoints') || '0') || undefined;
    const examFileName = (formData.get('examFileName') as string) || 'exam.pdf';
    const providerUsed = (formData.get('providerUsed') as string) || 'unknown';
    const modelUsed = (formData.get('modelUsed') as string) || 'unknown';

    if (!file) return NextResponse.json({ error: 'PDF file is required' }, { status: 400 });

    const preset = getLayout(layout);
    if (!preset) return NextResponse.json({ error: 'Invalid layout' }, { status: 400 });

    let fields: HeaderFieldValues;
    try {
      fields = JSON.parse(fieldsRaw || '{}') as HeaderFieldValues;
    } catch {
      return NextResponse.json({ error: 'Invalid fields JSON' }, { status: 400 });
    }

    const pdfBuffer = Buffer.from(await file.arrayBuffer());
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    const page = pdfDoc.getPages()[0];

    let logo: LogoInput | undefined;
    if (logoFile && logoFile.size > 0) {
      const logoBuf = Buffer.from(await logoFile.arrayBuffer());
      if (isPng(logoBuf)) {
        const img = await pdfDoc.embedPng(logoBuf);
        logo = { image: img, width: img.width, height: img.height };
      } else if (isJpg(logoBuf)) {
        const img = await pdfDoc.embedJpg(logoBuf);
        logo = { image: img, width: img.width, height: img.height };
      } else {
        return NextResponse.json({ error: 'Logo must be a PNG or JPG image' }, { status: 400 });
      }
    }

    // Guard: can't use a logo-requiring preset without a logo.
    if (preset.requiresLogo && !logo) {
      return NextResponse.json(
        { error: 'The selected layout requires a logo. Upload a logo or pick a text-only layout.' },
        { status: 400 },
      );
    }

    const detectedHeight =
      headerHeightPoints && headerHeightPoints > 0 ? headerHeightPoints : page.getHeight() * 0.3;

    await renderHeader({
      pdfDoc,
      page,
      presetId: layout,
      fields,
      logo,
      headerHeight: detectedHeight,
    });

    const outBytes = await pdfDoc.save();

    // Persist a best-effort extraction record (does not block the download).
    try {
      await prisma.headerExtraction.create({
        data: {
          teacherId: user.id,
          examFileName,
          providerUsed,
          modelUsed,
          extractedFields: JSON.stringify(fields),
          selectedLayout: layout,
        },
      });
    } catch (dbErr) {
      console.warn('[exam-editor] failed to store header extraction record:', dbErr);
    }

    const safeName = examFileName.replace(/\.pdf$/i, '') + '-edited.pdf';
    return new Response(Buffer.from(outBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Content-Length': String(outBytes.length),
      },
    });
  } catch (error) {
    console.error('[exam-editor] regenerate failed:', error);
    return NextResponse.json({ error: 'Failed to regenerate exam PDF' }, { status: 500 });
  }
}
