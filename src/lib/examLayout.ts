/**
 * Server-side pdf-lib renderer for the Exam Editor header.
 *
 * Draws a white rectangle over the detected header band on page 1 only, then
 * redraws the (edited) header using the selected preset. Font size auto-shrinks
 * to fit the original height; only if content still can't fit at the minimum
 * size do we expand the white-out zone (covering more of page 1).
 *
 * The rest of page 1 and all other pages are left untouched.
 */
import { PDFDocument, PDFPage, PDFImage, rgb, StandardFonts } from 'pdf-lib';
import { LayoutPreset, HeaderFieldValues, getLayout } from './examLayouts.shared';

const WHITE = rgb(1, 1, 1);
const INK = rgb(0.12, 0.12, 0.12);
const MIN_SIZE = 6;
const MAX_EXPAND_FRACTION = 0.6;

export interface LogoInput {
  image: PDFImage;
  width: number; // natural px
  height: number; // natural px
}

export interface RenderHeaderOptions {
  pdfDoc: PDFDocument;
  page: PDFPage;
  presetId: string;
  fields: HeaderFieldValues;
  logo?: LogoInput;
  /** Detected safe-zone height in PDF points. */
  headerHeight: number;
}

interface Entry {
  text: string;
  bold: boolean;
  scale: number;
}

function buildEntries(fields: HeaderFieldValues): Entry[] {
  const out: Entry[] = [];
  if (fields.school_name) out.push({ text: fields.school_name, bold: true, scale: 1.15 });
  if (fields.exam_title) out.push({ text: fields.exam_title, bold: true, scale: 1.0 });
  if (fields.subject) out.push({ text: fields.subject, bold: false, scale: 1.0 });
  if (fields.class_or_form) out.push({ text: fields.class_or_form, bold: false, scale: 1.0 });
  if (fields.date) out.push({ text: `Date: ${fields.date}`, bold: false, scale: 0.95 });
  if (fields.time_duration) out.push({ text: `Time: ${fields.time_duration}`, bold: false, scale: 0.95 });
  if (fields.instructions) out.push({ text: `Instructions: ${fields.instructions}`, bold: false, scale: 0.85 });
  return out;
}

function wrapText(text: string, font: { widthOfTextAtSize: (t: string, s: number) => number }, size: number, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const candidate = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(candidate, size) > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

interface Plan {
  size: number;
  headerHeight: number;
  textArea: { left: number; right: number; top: number; bottom: number; align: 'left' | 'center' | 'right' };
  logoBox?: { x: number; y: number; w: number; h: number };
  wrapped: { text: string; size: number; bold: boolean }[];
  textBlockHeight: number;
}

export async function renderHeader(opts: RenderHeaderOptions): Promise<{ headerHeight: number }> {
  const presetOrUndefined = getLayout(opts.presetId);
  if (!presetOrUndefined) throw new Error(`Unknown layout: ${opts.presetId}`);
  const preset: LayoutPreset = presetOrUndefined;

  const page = opts.page;
  const pageWidth = page.getWidth();
  const pageHeight = page.getHeight();

  const regular = await opts.pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await opts.pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Guard: a logo-requiring preset without a logo is invalid.
  if (preset.requiresLogo && !opts.logo) {
    throw new Error('Selected layout requires a logo but none was supplied.');
  }

  const baseSize = preset.spacing === 'tight' ? 12 : preset.spacing === 'medium' ? 11 : 10;
  let size = baseSize;
  let headerHeight = opts.headerHeight;

  const padding = 8;

  // Logo dimensions (points), capped to fit the band.
  let logoW = 0;
  let logoH = 0;
  if (opts.logo) {
    const aspect = opts.logo.width / opts.logo.height;
    const maxH = headerHeight * (preset.logoPosition === 'left' || preset.logoPosition === 'top-left' ? 0.82 : 0.45);
    const maxW = pageWidth * 0.28;
    logoH = Math.min(maxH, maxW / aspect);
    logoW = logoH * aspect;
  }
  // Vertical space the logo consumes above the text (top-center / center only).
  const logoAbove =
    (preset.logoPosition === 'top-center' || preset.logoPosition === 'center') && opts.logo
      ? logoH + 8
      : 0;

  function computePlan(): Plan {
    const bandTop = pageHeight;
    const bandBottom = pageHeight - headerHeight;

    let textLeft = padding;
    const textRight = pageWidth - padding;
    let areaTop = bandTop - padding;
    const areaBottom = bandBottom + padding;
    let logoBox: Plan['logoBox'];

    if (opts.logo) {
      if (preset.logoPosition === 'left') {
        // logo left, text block to the right, both vertically centered.
        logoBox = { x: padding, y: bandTop - headerHeight / 2 - logoH / 2, w: logoW, h: logoH };
        textLeft = padding + logoW + 10;
      } else if (preset.logoPosition === 'top-left') {
        // two-column: logo top-left, text top-right, full band height.
        logoBox = { x: padding, y: bandTop - padding - logoH, w: logoW, h: logoH };
        textLeft = padding + logoW + 10;
      } else {
        // top-center / center: logo centered above the text.
        const cx = pageWidth / 2;
        logoBox = { x: cx - logoW / 2, y: bandTop - padding - logoH, w: logoW, h: logoH };
        areaTop = bandTop - padding - logoH - 8;
      }
    }

    const maxWidth = Math.max(20, textRight - textLeft);
    const lineHeightOf = (s: number) => s * 1.3;

    const wrapped: Plan['wrapped'] = [];
    let textBlockHeight = 0;
    for (const e of buildEntries(opts.fields)) {
      const ls = e.scale * size;
      const lines = wrapText(e.text, e.bold ? bold : regular, ls, maxWidth);
      for (const l of lines) {
        wrapped.push({ text: l, size: ls, bold: e.bold });
        textBlockHeight += lineHeightOf(ls);
      }
    }

    return {
      size,
      headerHeight,
      textArea: { left: textLeft, right: textRight, top: areaTop, bottom: areaBottom, align: preset.textAlign },
      logoBox,
      wrapped,
      textBlockHeight,
    };
  }

  // Fit loop: shrink font, then expand the white-out zone if truly needed.
  let plan = computePlan();
  let guard = 0;
  while (guard++ < 40) {
    const available = headerHeight - padding * 2 - logoAbove;
    if (plan.textBlockHeight <= available) break;
    if (size > MIN_SIZE) {
      size = Math.max(MIN_SIZE, +(size - 0.5).toFixed(2));
      plan = computePlan();
      continue;
    }
    // At minimum size and still overflowing → grow the white-out zone.
    const need = plan.textBlockHeight + padding * 2 + logoAbove;
    const cap = pageHeight * MAX_EXPAND_FRACTION;
    headerHeight = Math.min(Math.max(headerHeight, need), cap);
    plan = computePlan();
    break;
  }

  // White-out the (possibly expanded) header band, fully covering page 1 top.
  page.drawRectangle({
    x: 0,
    y: pageHeight - plan.headerHeight,
    width: pageWidth,
    height: plan.headerHeight,
    color: WHITE,
    opacity: 1,
    borderWidth: 0,
  });

  // Logo.
  if (opts.logo && plan.logoBox) {
    page.drawImage(opts.logo.image, {
      x: plan.logoBox.x,
      y: plan.logoBox.y,
      width: plan.logoBox.w,
      height: plan.logoBox.h,
    });
  }

  // Text, vertically centered in the text area.
  const availH = plan.textArea.top - plan.textArea.bottom;
  const topPad = Math.max(0, (availH - plan.textBlockHeight) / 2);
  let y = plan.textArea.top - topPad;
  for (const line of plan.wrapped) {
    const lh = line.size * 1.3;
    y -= lh;
    const font = line.bold ? bold : regular;
    const tw = font.widthOfTextAtSize(line.text, line.size);
    let x = plan.textArea.left;
    if (plan.textArea.align === 'right') x = plan.textArea.right - tw;
    else if (plan.textArea.align === 'center') x = (plan.textArea.left + plan.textArea.right) / 2 - tw / 2;
    page.drawText(line.text, { x, y: y + line.size * 0.18, size: line.size, font, color: INK });
  }

  return { headerHeight: plan.headerHeight };
}
