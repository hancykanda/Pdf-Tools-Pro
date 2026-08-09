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
import { type HeaderFieldValues } from './examLayouts.shared';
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
  /** Auto-detected header fraction (the value to reset to; never the manual override). */
  autoSafeZoneFraction: number;
  /** How the boundary was found: rule-line | whitespace-gap | fallback-30% | cached | manual. */
  detectMethod: string;
  headerHeightPoints: number;
  pageWidthPoints: number;
  pageHeightPoints: number;
  fields: HeaderFieldValues;
  rawText: string;
  provider: string | null;
  model: string | null;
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
  let detectMethod: string;
  let rawText = '';

  if (cached) {
    fields = cached.fields;
    provider = cached.provider;
    model = cached.model;
    safeZoneFraction = cached.safeZoneFraction;
    detectMethod = 'cached';
  } else {
    // 3. Detect the header/body boundary from line-level OCR boxes.
    const zone = await detectSafeZone(imageBuffer, imageWidth, imageHeight);
    safeZoneFraction = zone.safeZoneFraction;
    detectMethod = zone.signal;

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

  return {
    hash,
    previewImage,
    imageWidth,
    imageHeight,
    headerBox,
    safeZoneFraction,
    autoSafeZoneFraction: safeZoneFraction,
    detectMethod,
    headerHeightPoints,
    pageWidthPoints,
    pageHeightPoints,
    fields,
    rawText,
    provider,
    model,
    cached: Boolean(cached),
  };
}

export interface ReExtractResult {
  fields: HeaderFieldValues;
  rawText: string;
  provider: string | null;
  model: string | null;
}

/**
 * Re-run OCR + LLM extraction on an already-rasterized page-1 image using a
 * teacher-supplied boundary. Skips rasterization and auto-detection — used when
 * the teacher drags the header boundary in the UI and we must re-read the
 * (possibly changed) header text before showing the edit form.
 *
 * `boundaryPx` is the new header/body boundary in image pixels.
 */
export async function reExtractFromRegion(
  imageBuffer: Buffer,
  imageWidth: number,
  imageHeight: number,
  boundaryPx: number,
): Promise<ReExtractResult> {
  const clampedPx = Math.min(Math.max(Math.round(boundaryPx), 1), imageHeight);
  const rawText = await ocrHeaderText(imageBuffer, headerRegion(imageWidth, clampedPx));
  const extracted = await extractHeaderFields(rawText || '(no text detected)');
  return {
    fields: extracted.fields,
    rawText,
    provider: extracted.provider,
    model: extracted.model,
  };
}
