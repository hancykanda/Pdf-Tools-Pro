/**
 * Server-side pdf-lib renderer for the Exam Editor header.
 *
 * Draws a white rectangle over the header band on page 1 only (the band height
 * is exactly the boundary the teacher confirmed — auto-detected or manually
 * adjusted), then redraws the (edited) header using the "Standard Centered"
 * layout with the Inter typeface.
 *
 * The content is bottom-aligned within the band: the header block sits at the
 * bottom and any leftover space (zone height minus the actual content height)
 * stays above it as a single margin. Lines use a fixed, natural line-height
 * (never spread evenly across the zone). Font size auto-shrinks to fit a
 * too-small band; we never expand the white-out past the chosen boundary so
 * body content is never covered.
 *
 * The rest of page 1 and all other pages are left untouched.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, PDFPage, PDFImage, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { LayoutPreset, HeaderFieldValues, getLayout, defaultHeaderStyles, type HeaderStyles, type StyleTarget } from './examLayouts.shared';

const WHITE = rgb(1, 1, 1);
const INK = rgb(0.12, 0.12, 0.12);
const MIN_SIZE = 6;

// Inter font files (bundled in src/lib/fonts) are embedded for every exam so
// the header uses a consistent typeface regardless of the source PDF's font.
const FONT_DIR = path.join(process.cwd(), 'src', 'lib', 'fonts');

async function loadInterFonts(pdfDoc: PDFDocument) {
  // pdf-lib needs fontkit registered to embed custom (TTF) fonts like Inter.
  pdfDoc.registerFontkit(fontkit);
  const read = (f: string) => fs.readFileSync(path.join(FONT_DIR, f));
  const [regular, bold, italic, boldItalic] = await Promise.all([
    pdfDoc.embedFont(read('Inter-Regular.ttf')),
    pdfDoc.embedFont(read('Inter-Bold.ttf')),
    pdfDoc.embedFont(read('Inter-Italic.ttf')),
    pdfDoc.embedFont(read('Inter-BoldItalic.ttf')),
  ]);
  return { regular, bold, italic, boldItalic };
}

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
  /** Per-target font size + style (bold / italic / underline) for the header. */
  styles?: HeaderStyles;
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

export async function renderHeader(opts: RenderHeaderOptions): Promise<{ headerHeight: number }> {
  const presetOrUndefined = getLayout(opts.presetId);
  if (!presetOrUndefined) throw new Error(`Unknown layout: ${opts.presetId}`);
  const preset: LayoutPreset = presetOrUndefined;

  const page = opts.page;
  const pageWidth = page.getWidth();
  const pageHeight = page.getHeight();

  const fonts = await loadInterFonts(opts.pdfDoc);
  const pickFont = (b?: boolean, i?: boolean) =>
    b && i ? fonts.boldItalic : i ? fonts.italic : b ? fonts.bold : fonts.regular;

  // Guard: a logo-requiring preset without a logo is invalid.
  if (preset.requiresLogo && !opts.logo) {
    throw new Error('Selected layout requires a logo but none was supplied.');
  }

  const headerHeight = opts.headerHeight;
  const padding = 8;
  const leftMargin = padding;
  const rightMargin = pageWidth - padding;
  const cx = pageWidth / 2;
  const lhOf = (s: number) => s * 1.3;
  const RULE_THICKNESS = 2.5;

  // Merge user styles over defaults.
  const styles: Record<StyleTarget, { size: number; bold: boolean; italic: boolean; underline: boolean }> = {
    ...defaultHeaderStyles(),
    ...(opts.styles || {}),
  } as Record<StyleTarget, { size: number; bold: boolean; italic: boolean; underline: boolean }>;

  // Build the "Standard Centered" layout for a given scale factor:
  //   1. Logo (centered)            2. School name (centered)
  //   3. Class/Form (centered)      4. Subject (centered)
  //   5. Time (left) / Date (right) on one line
  //   6. a bold rule beneath
  // Each block uses its own size + style (bold / italic / underline). Returns
  // the rows plus the measured total height so we can auto-shrink to fit.
  interface Row {
    kind: 'logo' | 'center' | 'timedate' | 'rule';
    text?: string;
    size?: number;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
    timeText?: string;
    dateText?: string;
  }

  const CENTER_TARGETS: { key: StyleTarget; field: keyof HeaderFieldValues }[] = [
    { key: 'school_name', field: 'school_name' },
    { key: 'class_or_form', field: 'class_or_form' },
    { key: 'subject', field: 'subject' },
  ];

  function computeRows(scale: number): { rows: Row[]; logoW: number; logoH: number; total: number } {
    let logoW = 0;
    let logoH = 0;
    if (opts.logo) {
      const aspect = opts.logo.width / opts.logo.height;
      const maxH = headerHeight * 0.45;
      const maxW = pageWidth * 0.28;
      logoH = Math.min(maxH, maxW / aspect);
      logoW = logoH * aspect;
    }

    const maxTextW = pageWidth - padding * 2;
    const rows: Row[] = [];

    if (opts.logo) rows.push({ kind: 'logo' });

    for (const t of CENTER_TARGETS) {
      const val = opts.fields[t.field];
      if (!val) continue;
      const st = styles[t.key];
      const size = st.size * scale;
      const font = pickFont(st.bold, st.italic);
      const lines = wrapText(val, font, size, maxTextW);
      for (const l of lines) {
        rows.push({ kind: 'center', text: l, size, bold: st.bold, italic: st.italic, underline: st.underline });
      }
    }

    const td = styles.time_date;
    const tdSize = td.size * scale;
    const timeText = opts.fields.time_duration ? `Time: ${opts.fields.time_duration}` : '';
    const dateText = opts.fields.date ? `Date: ${opts.fields.date}` : '';
    if (timeText || dateText) {
      rows.push({ kind: 'timedate', timeText, dateText, size: tdSize, bold: td.bold, italic: td.italic, underline: td.underline });
    }

    rows.push({ kind: 'rule' });

    let total = 0;
    for (const r of rows) {
      if (r.kind === 'logo') total += logoH + 6;
      else if (r.kind === 'center') total += lhOf(r.size!);
      else if (r.kind === 'timedate') total += 4 + lhOf(r.size!);
      else if (r.kind === 'rule') total += 6 + RULE_THICKNESS;
    }
    return { rows, logoW, logoH, total };
  }

  // Fit loop: shrink a global scale factor until the layout fits the chosen
  // band (we never expand the white-out past `headerHeight`). Stops once the
  // smallest effective size would drop below MIN_SIZE.
  const ALL_TARGETS: StyleTarget[] = ['school_name', 'class_or_form', 'subject', 'time_date'];
  let scale = 1;
  let layout = computeRows(scale);
  let guard = 0;
  while (guard++ < 60) {
    const available = headerHeight - padding * 2;
    const minEff = Math.min(...ALL_TARGETS.map((k) => styles[k].size * scale));
    if (layout.total <= available) break;
    if (minEff <= MIN_SIZE) break;
    scale = Math.max(0.4, +(scale - 0.05).toFixed(2));
    layout = computeRows(scale);
  }

  // White-out the header band, fully covering page 1 top.
  page.drawRectangle({
    x: 0,
    y: pageHeight - headerHeight,
    width: pageWidth,
    height: headerHeight,
    color: WHITE,
    opacity: 1,
    borderWidth: 0,
  });

  // Bottom-anchor the whole block: leftover space (zone height minus the actual
  // content height) stays above it as a single margin. Lines use a fixed,
  // natural line-height — none of the leftover space is distributed between
  // individual lines.
  const bandBottom = pageHeight - headerHeight;
  const blockBottom = bandBottom + padding;
  let y = blockBottom + layout.total;

  const drawUnderline = (x: number, baselineY: number, w: number, size: number) => {
    const t = Math.max(0.5, size * 0.06);
    page.drawRectangle({ x, y: baselineY - size * 0.12, width: w, height: t, color: INK, borderWidth: 0 });
  };

  for (const r of layout.rows) {
    if (r.kind === 'logo') {
      const h = layout.logoH;
      page.drawImage(opts.logo!.image, { x: cx - layout.logoW / 2, y: y - h, width: layout.logoW, height: h });
      y -= h + 6;
    } else if (r.kind === 'center') {
      const lh = lhOf(r.size!);
      const font = pickFont(r.bold, r.italic);
      const tw = font.widthOfTextAtSize(r.text!, r.size!);
      const x = cx - tw / 2;
      const baselineY = y - lh + r.size! * 0.18;
      page.drawText(r.text!, { x, y: baselineY, size: r.size!, font, color: INK });
      if (r.underline) drawUnderline(x, baselineY, tw, r.size!);
      y -= lh;
    } else if (r.kind === 'timedate') {
      const lh = lhOf(r.size!);
      const baselineY = y - lh + r.size! * 0.18;
      const font = pickFont(r.bold, r.italic);
      if (r.timeText) {
        const tw = font.widthOfTextAtSize(r.timeText, r.size!);
        page.drawText(r.timeText, { x: leftMargin, y: baselineY, size: r.size!, font, color: INK });
        if (r.underline) drawUnderline(leftMargin, baselineY, tw, r.size!);
      }
      if (r.dateText) {
        const dw = font.widthOfTextAtSize(r.dateText, r.size!);
        const x = rightMargin - dw;
        page.drawText(r.dateText, { x, y: baselineY, size: r.size!, font, color: INK });
        if (r.underline) drawUnderline(x, baselineY, dw, r.size!);
      }
      y -= 4 + lh;
    } else if (r.kind === 'rule') {
      page.drawRectangle({
        x: leftMargin,
        y: y - RULE_THICKNESS,
        width: rightMargin - leftMargin,
        height: RULE_THICKNESS,
        color: INK,
        borderWidth: 0,
      });
      y -= 6 + RULE_THICKNESS;
    }
  }

  return { headerHeight };
}
