/**
 * Orchestrates the Exam Editor extraction flow:
 *   rasterize page 1 → detect safe zone → OCR header → LLM structured fields.
 *
 * Results are cached by a hash of the rasterized header image so re-uploading
 * the same exam skips the (OCR + LLM) API work.
 */
import { PDFDocument } from 'pdf-lib';
import { pdfToImages } from './pdftoppm';
import { detectSafeZone, ocrHeaderText, headerRegion } from './examOcr';
import { extractHeaderFields } from './examLlm';
import { recommendLayouts, type HeaderFieldValues, type LayoutRecommendation } from './examLayouts.shared';
import { getCachedExtraction, setCachedExtraction, headerImageHash } from './examCache';

const DPI = 150;

function pngSize(buf: Buffer): { width: number; height: number } {
  // PNG IHDR: width @ offset 16, height @ offset 20 (big-endian).
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

export interface ExtractResult {
  hash: string;
  previewImage: string; // data URL (page-1 PNG)
  imageWidth: number;
  imageHeight: number;
  /** Detected header band rectangle in image pixels (for UI highlight). */
  headerBox: { x: number; y: number; width: number; height: number };
  safeZoneFraction: number;
  headerHeightPoints: number;
  pageWidthPoints: number;
  pageHeightPoints: number;
  fields: HeaderFieldValues;
  rawText: string;
  provider: string | null;
  model: string | null;
  layouts: LayoutRecommendation[];
  recommendedLayoutId: string;
  cached: boolean;
}

export async function extractExamHeader(pdfBuffer: Buffer): Promise<ExtractResult> {
  const pdfDoc = await PDFDocument.load(pdfBuffer);
  const page = pdfDoc.getPages()[0];
  const pageWidthPoints = page.getWidth();
  const pageHeightPoints = page.getHeight();

  // 1. Rasterize page 1 (poppler pdftoppm — already used project-wide).
  const raster = await pdfToImages(pdfBuffer, {
    dpi: DPI,
    format: 'png',
    firstPage: 1,
    lastPage: 1,
  });
  const imageBuffer = raster.images[0];
  const { width: imageWidth, height: imageHeight } = pngSize(imageBuffer);
  const previewImage = `data:image/png;base64,${imageBuffer.toString('base64')}`;

  // 2. Cache key = hash of the header image.
  const hash = headerImageHash(imageBuffer);
  const cached = await getCachedExtraction(hash);

  let fields: HeaderFieldValues;
  let provider: string | null;
  let model: string | null;
  let safeZoneFraction: number;
  let rawText = '';

  if (cached) {
    fields = cached.fields;
    provider = cached.provider;
    model = cached.model;
    safeZoneFraction = cached.safeZoneFraction;
  } else {
    // 3. Detect the header/body boundary from line-level OCR boxes.
    const zone = await detectSafeZone(imageBuffer, imageWidth, imageHeight);
    safeZoneFraction = zone.safeZoneFraction;

    // 4. OCR the header band text via node-tesseract-ocr.
    rawText = await ocrHeaderText(imageBuffer, headerRegion(imageWidth, zone.safeZonePx));

    // 5. LLM → structured fields (Groq → Gemini fallback).
    const extracted = await extractHeaderFields(rawText || '(no text detected)');
    fields = extracted.fields;
    provider = extracted.provider;
    model = extracted.model;

    await setCachedExtraction(hash, {
      fields,
      provider,
      model,
      safeZoneFraction,
      headerHeightPoints: safeZoneFraction * pageHeightPoints,
    });
  }

  const headerHeightPoints = safeZoneFraction * pageHeightPoints;
  const headerBox = {
    x: 0,
    y: 0,
    width: imageWidth,
    height: Math.round(safeZoneFraction * imageHeight),
  };

  // 6. Initial layout recommendation (no logo supplied yet).
  const layouts = recommendLayouts({
    hasLogo: false,
    headerHeightPoints,
    pageWidthPoints,
    fields,
  });
  const recommendedLayoutId = layouts.find((l) => l.recommended)?.id ?? 'no-logo';

  return {
    hash,
    previewImage,
    imageWidth,
    imageHeight,
    headerBox,
    safeZoneFraction,
    headerHeightPoints,
    pageWidthPoints,
    pageHeightPoints,
    fields,
    rawText,
    provider,
    model,
    layouts,
    recommendedLayoutId,
    cached: Boolean(cached),
  };
}
