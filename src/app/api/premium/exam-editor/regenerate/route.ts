import { NextRequest, NextResponse } from 'next/server';
import { PDFDocument } from 'pdf-lib';
import { getCurrentUser, hasPremiumAccess } from '@/lib/auth';
import { rejectOversized } from '@/lib/limit';
import { clientIp, rateLimit } from '@/lib/ratelimit';
import { renderHeader, type LogoInput } from '@/lib/examLayout';
import { getLayout, type HeaderFieldValues, type HeaderStyles } from '@/lib/examLayouts.shared';
import { pdfToImages } from '@/lib/pdftoppm';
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
    const layout = (formData.get('layout') as string) || 'standard-centered';
    const fieldsRaw = formData.get('fields') as string | null;
    const headerHeightPoints = Number(formData.get('headerHeightPoints') || '0') || undefined;
    const examFileName = (formData.get('examFileName') as string) || 'exam.pdf';
    const providerUsed = (formData.get('providerUsed') as string) || 'unknown';
    const modelUsed = (formData.get('modelUsed') as string) || 'unknown';

    // Manual-boundary override analytics (sent by the client when the teacher
    // drags the header boundary). All best-effort: missing values just mean
    // "not overridden / unknown".
    const manualOverrideRaw = formData.get('manualOverride');
    const manualOverride = manualOverrideRaw === 'true' || manualOverrideRaw === '1';
    const autoDetectedFraction = Number(formData.get('autoDetectedFraction') || 'NaN');
    const finalFraction = Number(formData.get('finalFraction') || 'NaN');
    const detectMethod = (formData.get('detectMethod') as string) || 'unknown';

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

    // Per-block font size + style (bold / italic / underline) chosen by the teacher.
    let styles: HeaderStyles | undefined;
    try {
      const raw = formData.get('styles') as string | null;
      if (raw) styles = JSON.parse(raw) as HeaderStyles;
    } catch {
      styles = undefined;
    }

    await renderHeader({
      pdfDoc,
      page,
      presetId: layout,
      fields,
      logo,
      headerHeight: detectedHeight,
      styles,
    });

    const outBytes = await pdfDoc.save();

    // Persist a best-effort extraction record (does not block the download).
    // Logs both the auto-detected boundary and the final (possibly manually
    // overridden) boundary so we can measure detector quality over time.
    try {
      await prisma.headerExtraction.create({
        data: {
          teacherId: user.id,
          examFileName,
          providerUsed,
          modelUsed,
          extractedFields: JSON.stringify(fields),
          selectedLayout: layout,
          manualOverride,
          detectMethod,
          autoDetectedFraction: Number.isFinite(autoDetectedFraction) ? autoDetectedFraction : null,
          finalFraction: Number.isFinite(finalFraction) ? finalFraction : null,
        },
      });
    } catch (dbErr) {
      console.warn('[exam-editor] failed to store header extraction record:', dbErr);
    }

    // Rasterize page 1 of the generated PDF to a PNG so the client can show a
    // real visual preview in the popup (browser PDF viewers are unreliable in
    // an <iframe>). Base64 keeps it in the same JSON response as the PDF.
    let previewBase64 = '';
    try {
      const raster = await pdfToImages(Buffer.from(outBytes), {
        dpi: 110,
        format: 'png',
        firstPage: 1,
        lastPage: 1,
      });
      previewBase64 = raster.images[0].toString('base64');
    } catch (rasterErr) {
      console.warn('[exam-editor] preview rasterization failed:', rasterErr);
    }

    const safeName = examFileName.replace(/\.pdf$/i, '') + '-edited.pdf';
    return NextResponse.json({
      fileName: safeName,
      pdf: Buffer.from(outBytes).toString('base64'),
      preview: previewBase64,
    });
  } catch (error) {
    console.error('[exam-editor] regenerate failed:', error);
    return NextResponse.json({ error: 'Failed to regenerate exam PDF' }, { status: 500 });
  }
}
