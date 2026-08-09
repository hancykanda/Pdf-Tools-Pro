/**
 * Exam header layout presets — client-safe (no server-only imports).
 *
 * Shared by the server-side pdf-lib renderer (examLayout.ts) and the client UI.
 * A single exam-header layout: "Standard Centered".
 */
export type LayoutId = 'standard-centered';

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
    id: 'standard-centered',
    name: 'Standard Centered',
    description:
      'Centered logo, then school name, class/form and subject centered; Time (left) and Date (right) on one line, with a bold rule beneath.',
    requiresLogo: false,
    logoPosition: 'center',
    textAlign: 'center',
    spacing: 'medium',
    thumbnail: 'center',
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
}

/** The styleable blocks of the Standard Centered header. */
export type StyleTarget = 'school_name' | 'class_or_form' | 'subject' | 'time_date';

/** Per-block font styling the teacher can tune in the UI. */
export interface FieldStyle {
  size: number;
  bold: boolean;
  italic: boolean;
  underline: boolean;
}

export type HeaderStyles = Partial<Record<StyleTarget, FieldStyle>>;

/** Sensible defaults for the header blocks. */
export function defaultHeaderStyles(): Record<StyleTarget, FieldStyle> {
  return {
    school_name: { size: 16, bold: true, italic: false, underline: false },
    class_or_form: { size: 13, bold: false, italic: false, underline: false },
    subject: { size: 13, bold: false, italic: false, underline: false },
    time_date: { size: 12, bold: false, italic: false, underline: false },
  };
}
