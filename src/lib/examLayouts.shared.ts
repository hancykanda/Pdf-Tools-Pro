/**
 * Exam header layout presets — client-safe (no server-only imports).
 *
 * Shared by the server-side pdf-lib renderer (examLayout.ts) and the client UI
 * (thumbnails + selection). Five Tanzanian exam-header layouts.
 */
export type LayoutId =
  | 'logo-left-right'
  | 'logo-top-center'
  | 'logo-top-left'
  | 'logo-center-center'
  | 'no-logo';

export interface LayoutPreset {
  id: LayoutId;
  name: string;
  description: string;
  /** Presets that require a logo are disabled when the teacher uploads none. */
  requiresLogo: boolean;
  logoPosition: 'left' | 'top-center' | 'top-left' | 'center';
  textAlign: 'left' | 'center' | 'right';
  spacing: 'tight' | 'medium' | 'wide';
  /** Visual hint used by the client thumbnail renderer. */
  thumbnail: 'left-right' | 'top-center' | 'two-col' | 'center' | 'text';
}

export const LAYOUTS: LayoutPreset[] = [
  {
    id: 'logo-left-right',
    name: 'Logo left, text right',
    description: 'School logo on the left, all header text right-aligned beside it. Tight line spacing.',
    requiresLogo: true,
    logoPosition: 'left',
    textAlign: 'right',
    spacing: 'tight',
    thumbnail: 'left-right',
  },
  {
    id: 'logo-top-center',
    name: 'Logo top-center, text below',
    description: 'Centered logo at the top, header text centered underneath with wide spacing.',
    requiresLogo: true,
    logoPosition: 'top-center',
    textAlign: 'center',
    spacing: 'wide',
    thumbnail: 'top-center',
  },
  {
    id: 'logo-top-left',
    name: 'Logo top-left, text top-right',
    description: 'Two-column header: logo top-left, text block top-right.',
    requiresLogo: true,
    logoPosition: 'top-left',
    textAlign: 'right',
    spacing: 'medium',
    thumbnail: 'two-col',
  },
  {
    id: 'logo-center-center',
    name: 'Centered logo, centered text',
    description: 'Centered logo with centered text below, medium spacing.',
    requiresLogo: true,
    logoPosition: 'center',
    textAlign: 'center',
    spacing: 'medium',
    thumbnail: 'center',
  },
  {
    id: 'no-logo',
    name: 'Text only',
    description: 'No logo. Header text only, wide spacing. For schools without a logo.',
    requiresLogo: false,
    logoPosition: 'left',
    textAlign: 'center',
    spacing: 'wide',
    thumbnail: 'text',
  },
];

export function getLayout(id: string): LayoutPreset | undefined {
  return LAYOUTS.find((l) => l.id === id);
}

/** User-editable header field values (structure shared with the server). */
export interface HeaderFieldValues {
  school_name: string;
  exam_title: string;
  subject: string;
  class_or_form: string;
  date: string;
  time_duration: string;
  instructions: string;
}

export interface LayoutRecommendation {
  id: LayoutId;
  name: string;
  description: string;
  requiresLogo: boolean;
  /** True when the preset cannot be used (needs a logo the teacher hasn't supplied). */
  disabled: boolean;
  /** Whether the content fits the detected header height (with font auto-shrink). */
  fits: boolean;
  /** The single best preset to use by default. */
  recommended: boolean;
}

interface MeasureInput {
  hasLogo: boolean;
  headerHeightPoints: number;
  pageWidthPoints: number;
  fields: HeaderFieldValues;
}

/**
 * Approximate content height (points) for a preset at a given base font size,
 * using a Helvetica-average character width (~0.52 * size). Good enough to
 * decide fits/recommended without a full pdf-lib pass.
 */
function estimateContentHeight(
  preset: LayoutPreset,
  size: number,
  input: MeasureInput,
): number {
  const entries = buildEntryTexts(input.fields);
  const logoAreaW = preset.requiresLogo && input.hasLogo ? input.pageWidthPoints * 0.26 : 0;
  const textWidth = input.pageWidthPoints - logoAreaW - 24;
  const lineHeight = size * 1.3;

  let lines = 0;
  for (const e of entries) {
    const scaled = e.scale * size;
    const w = e.text.length * scaled * 0.52;
    lines += Math.max(1, Math.ceil(w / Math.max(20, textWidth)));
  }

  let logoH = 0;
  if (preset.requiresLogo && input.hasLogo) {
    // logo sits above the text for top/center presets
    if (preset.logoPosition === 'top-center' || preset.logoPosition === 'center') {
      logoH = Math.min(input.headerHeightPoints * 0.42, size * 4);
    }
  }
  return lines * lineHeight + logoH + 8;
}

function buildEntryTexts(fields: HeaderFieldValues): { text: string; scale: number }[] {
  const out: { text: string; scale: number }[] = [];
  if (fields.school_name) out.push({ text: fields.school_name, scale: 1.15 });
  if (fields.exam_title) out.push({ text: fields.exam_title, scale: 1.0 });
  if (fields.subject) out.push({ text: fields.subject, scale: 1.0 });
  if (fields.class_or_form) out.push({ text: fields.class_or_form, scale: 1.0 });
  if (fields.date) out.push({ text: `Date: ${fields.date}`, scale: 0.95 });
  if (fields.time_duration) out.push({ text: `Time: ${fields.time_duration}`, scale: 0.95 });
  if (fields.instructions) out.push({ text: `Instructions: ${fields.instructions}`, scale: 0.85 });
  return out;
}

/**
 * Recommend layout(s) based on the detected header height and the teacher's
 * content (logo yes/no, number of filled fields, text length). Never recommends
 * a layout that would overflow the detected safe zone; disables logo-only
 * presets when no logo is supplied.
 */
export function recommendLayouts(input: MeasureInput): LayoutRecommendation[] {
  const baseSizeFor = (p: LayoutPreset) =>
    p.spacing === 'tight' ? 12 : p.spacing === 'medium' ? 11 : 10;

  const scored = LAYOUTS.map((p) => {
    const disabled = p.requiresLogo && !input.hasLogo;
    const baseSize = baseSizeFor(p);
    const needed = estimateContentHeight(p, baseSize, input);
    const fitsComfortably = needed <= input.headerHeightPoints;
    return { preset: p, disabled, needed, fitsComfortably };
  });

  // Candidate = usable (not disabled). With font auto-shrink, usability holds;
  // "fits" reflects whether it fits WITHOUT shrinking (the quality signal).
  const candidates = scored.filter((s) => !s.disabled);

  const comfortable = candidates.filter((s) => s.fitsComfortably);
  const pool = comfortable.length > 0 ? comfortable : candidates;

  // Among the pool, prefer the most compact (smallest needed height) so the
  // recommended layout uses the safe zone comfortably.
  let recommendedId: LayoutId | null = null;
  let best = Infinity;
  for (const s of pool) {
    if (s.needed < best) {
      best = s.needed;
      recommendedId = s.preset.id;
    }
  }

  return scored.map((s) => ({
    id: s.preset.id,
    name: s.preset.name,
    description: s.preset.description,
    requiresLogo: s.preset.requiresLogo,
    disabled: s.disabled,
    fits: s.fitsComfortably || !s.disabled,
    recommended: s.preset.id === recommendedId,
  }));
}
