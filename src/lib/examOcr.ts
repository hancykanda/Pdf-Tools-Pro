/**
 * Exam header OCR + safe-zone detection.
 *
 * - `ocrHeaderText` crops the detected header band with sharp and runs
 *   `node-tesseract-ocr` (the project's chosen OCR lib) on that crop only — this
 *   is more reliable than node-tesseract-ocr's own (broken) `rectangle` option.
 * - `detectSafeZone` runs tesseract in TSV mode (same engine) and reads
 *   line-level bounding boxes so we can locate the header/body boundary by the
 *   first large horizontal whitespace gap / rule line (no pixel decoding needed).
 *
 * Both operate on the rasterized page-1 PNG produced by `pdfToImages`.
 */
import { writeFileSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
import { recognize } from 'node-tesseract-ocr';
import { runCommand, makeTempDir, which } from './cli';

const TESSERACT = which('tesseract') || 'tesseract';

export interface LineBox {
  left: number;
  top: number;
  width: number;
  height: number;
  text: string;
}

export interface SafeZone {
  /** Bottom of the header band, in image pixels. */
  safeZonePx: number;
  /** safeZonePx / imageHeight. */
  safeZoneFraction: number;
  /** Line-level bounding boxes inside the band (for UI highlight / debugging). */
  lines: LineBox[];
}

/** Crop the header band and OCR it, returning the raw header string. */
export async function ocrHeaderText(
  imageBuffer: Buffer,
  region: { left: number; top: number; width: number; height: number },
): Promise<string> {
  try {
    const cropped = await sharp(imageBuffer)
      .extract({
        left: Math.max(0, Math.round(region.left)),
        top: Math.max(0, Math.round(region.top)),
        width: Math.max(1, Math.round(region.width)),
        height: Math.max(1, Math.round(region.height)),
      })
      .png()
      .toBuffer();

    const text = await recognize(cropped, { lang: 'eng', oem: 1, psm: 6 });
    return text.replace(/\s+/g, ' ').trim();
  } catch (err) {
    console.error('[exam-editor] OCR failed:', err);
    return '';
  }
}

function parseTsvLine(row: string): LineBox | null {
  const cols = row.split('\t');
  if (cols.length < 12) return null;
  const level = Number(cols[0]);
  if (level !== 3) return null; // level 3 = line
  const left = Number(cols[6]);
  const top = Number(cols[7]);
  const width = Number(cols[8]);
  const height = Number(cols[9]);
  if ([left, top, width, height].some((n) => Number.isNaN(n))) return null;
  return { left, top, width, height, text: cols[11] ?? '' };
}

/** Locate the header/body boundary using line-level bounding boxes. */
export async function detectSafeZone(
  imageBuffer: Buffer,
  width: number,
  height: number,
): Promise<SafeZone> {
  const { dir, cleanup } = makeTempDir('examzone-');
  try {
    const inPath = `${dir}/page.png`;
    const outBase = `${dir}/out`;
    writeFileSync(inPath, imageBuffer);

    // `tsv` is a tesseract config file (writes <outBase>.tsv with line boxes).
    const res = await runCommand(
      TESSERACT,
      [inPath, outBase, '--psm', '6', '-l', 'eng', 'tsv'],
      { timeoutMs: 120_000 },
    );

    const lines: LineBox[] = [];
    if (res.code === 0) {
      const tsv = readFileSync(`${outBase}.tsv`, 'utf8');
      for (const raw of tsv.split('\n').slice(1)) {
        if (!raw.trim()) continue;
        const box = parseTsvLine(raw);
        if (box && box.top < height * 0.5) lines.push(box);
      }
    }

    if (lines.length === 0) {
      return { safeZonePx: Math.round(height * 0.3), safeZoneFraction: 0.3, lines: [] };
    }

    const bottoms = lines.map((l) => l.top + l.height);
    const maxBottom = Math.max(...bottoms);
    // Margin ~ half a line height below the last header line.
    const lastLine = lines.reduce((a, b) => (b.top + b.height > a.top + a.height ? b : a));
    const margin = lastLine.height * 0.6;
    const safeZonePx = Math.min(Math.round(maxBottom + margin), Math.round(height * 0.5));
    return { safeZonePx, safeZoneFraction: safeZonePx / height, lines };
  } catch (err) {
    console.error('[exam-editor] safe-zone detection failed:', err);
    return { safeZonePx: Math.round(height * 0.3), safeZoneFraction: 0.3, lines: [] };
  } finally {
    cleanup();
  }
}

/** Build a crop rectangle for the detected header band (top of the image). */
export function headerRegion(width: number, safeZonePx: number) {
  return { left: 0, top: 0, width, height: Math.max(1, Math.round(safeZonePx)) };
}
