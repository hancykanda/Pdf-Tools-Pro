/**
 * Shared types for the CV file tools (passport photo, document organizer,
 * CV-to-PDF hub). Client-safe: no server imports here.
 *
 * Mirrors `content/cv/tools/{country}/{locale}.json`.
 */

export interface CvToolFaq {
  question: string;
  answer: string;
}

/** One localized tool section inside a tools JSON file. */
export interface CvToolSection {
  /** Meta title (unique per country/tool). */
  title: string;
  /** Meta description. */
  description: string;
  /** H1 shown on the page. */
  heading: string;
  intro: string;
  /** Long-form localized guide — minimum 60 words by content policy. */
  guide: string;
  howTo?: string[];
  faqs: CvToolFaq[];
  /** Optional UI label overrides; English defaults live in the components. */
  ui?: Record<string, string>;
}

export interface CvToolsFile {
  photo?: CvToolSection;
  organizer?: CvToolSection;
  cvToPdf?: CvToolSection;
}

export type CvToolsKey = keyof CvToolsFile;

/** Serialized photo preset passed to PhotoResizer. */
export interface PhotoPreset {
  code: string;
  name: string;
  label: string;
  widthPx: number;
  heightPx: number;
  widthMm: number;
  heightMm: number;
  background: string;
}

/** Serialized portal info passed to both tools. */
export interface PortalInfo {
  name: string;
  maxUploadMb: number;
  note: string;
}
