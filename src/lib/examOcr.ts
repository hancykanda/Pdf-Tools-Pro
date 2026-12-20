/**
 * Exam header OCR + safe-zone detection.
 *
 * - `ocrHeaderText` crops the detected header band with sharp and runs the
 *   `tesseract` CLI directly (spawned with an argv array + stdin, never a
 *   shell string) on that crop only. This replaces `node-tesseract-ocr`,
 *   which had an unsanitised-parameter command-injection advisory (no fix).
 * - `detectSafeZone` runs tesseract in TSV mode (same engine) and reads
 *   line-level bounding boxes so we can locate the header/body boundary by the
 *   first large horizontal whitespace gap / rule line (no pixel decoding needed).
 *
 * Both operate on the rasterized page-1 PNG produced by `pdfToImages`.
 */
import sharp from 'sharp';
import { runCommand } from '@/lib/cli';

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
  /**
   * How the boundary was determined — used by the UI to label the preview and
   * by analytics to measure auto-detection quality:
   *   'rule-line' | 'whitespace-gap' | 'fallback-30%' | 'manual'.
   */
  signal: string;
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

    // Direct CLI: argv array + stdin buffer means no shell interpolation.
    // `lang` is a fixed constant; user data never reaches the command line.
    const res = await runCommand(
      'tesseract',
      ['stdin', 'stdout', '-l', 'eng', '--oem', '1', '--psm', '6'],
      { inputBuffer: cropped, timeoutMs: 60_000 },
    );
    if (res.code !== 0) throw new Error(res.stderr.trim() || `tesseract exited ${res.code}`);
    return res.stdout.replace(/\s+/g, ' ').trim();
  } catch (err) {
    console.error('[exam-editor] OCR failed:', err);
    return '';
  }
}

// parseTsvLine removed — boundary detection is now pure image processing.

/**
 * Locate the header/body boundary using pure image processing (no OCR, no
 * fixed percentage). Scans the top 40% of the grayscale page:
 *   (a) a horizontal rule/line — a row where a high % of pixels are dark,
 *   (b) a whitespace gap — the largest vertical run of mostly-white rows
 *       between two text blocks.
 * Prefers (a); falls back to (b); only if neither is found uses a 25–35% last
 * resort. Logs the detected y + % of page height for verification.
 */
export async function detectSafeZone(
  imageBuffer: Buffer,
  width: number,
  height: number,
): Promise<SafeZone> {
  try {
    // Grayscale raw pixels (1 channel) for fast per-row analysis.
    const { data, info } = await sharp(imageBuffer)
      .grayscale()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const w = info.width;
    const h = info.height;
    const scanH = Math.max(1, Math.floor(h * 0.4)); // top 40% only

    // Fraction of dark pixels per row.
    const DARK = 128;
    const rowDark: number[] = new Array(scanH);
    for (let y = 0; y < scanH; y++) {
      let dark = 0;
      const off = y * w;
      for (let x = 0; x < w; x++) {
        if (data[off + x] < DARK) dark++;
      }
      rowDark[y] = dark / w;
    }

    // (a) Horizontal rule: a row where >= 60% of the width is dark.
    const RULE_RATIO = 0.6;
    let ruleY = -1;
    for (let y = 0; y < scanH; y++) {
      if (rowDark[y] >= RULE_RATIO) {
        ruleY = y;
        break;
      }
    }

    // (b) Whitespace gap: largest run of mostly-white rows between two text
    // rows. The top margin (whitespace before the first text row) is ignored.
    const TEXT_RATIO = 0.02;
    const isTextRow = (y: number) => rowDark[y] >= TEXT_RATIO;
    let textSeen = false;
    let runStart = -1;
    let bestGap = 0;
    let gapBottom = -1; // last whitespace row = header/body boundary
    for (let y = 0; y < scanH; y++) {
      if (isTextRow(y)) {
        if (runStart !== -1) {
          const gap = y - runStart;
          if (textSeen && gap > bestGap) {
            bestGap = gap;
            gapBottom = runStart;
          }
          runStart = -1;
        }
        textSeen = true;
      } else if (runStart === -1) {
        runStart = y;
      }
    }

    let safeZonePx: number;
    let signal: string;
    if (ruleY >= 0) {
      safeZonePx = ruleY + 1;
      signal = 'rule-line';
    } else if (bestGap > 0 && gapBottom >= 0) {
      safeZonePx = gapBottom + 1;
      signal = 'whitespace-gap';
    } else {
      safeZonePx = Math.round(h * 0.3);
      signal = 'fallback-30%';
    }

    // Generous clamps: never below 12%, never above 85% of the page.
    const MIN_FRACTION = 0.12;
    const MAX_FRACTION = 0.85;
    safeZonePx = Math.min(
      Math.max(safeZonePx, Math.round(h * MIN_FRACTION)),
      Math.round(h * MAX_FRACTION),
    );

    console.log(
      `[exam-editor] header boundary signal=${signal} y=${safeZonePx}px (${(safeZonePx / h * 100).toFixed(1)}% of page)`,
    );
    return { safeZonePx, safeZoneFraction: safeZonePx / h, signal, lines: [] };
  } catch (err) {
    console.error('[exam-editor] safe-zone detection failed:', err);
    return { safeZonePx: Math.round(height * 0.3), safeZoneFraction: 0.3, signal: 'fallback-30%', lines: [] };
  }
}

/** Build a crop rectangle for the detected header band (top of the image). */
export function headerRegion(width: number, safeZonePx: number) {
  return { left: 0, top: 0, width, height: Math.max(1, Math.round(safeZonePx)) };
}
