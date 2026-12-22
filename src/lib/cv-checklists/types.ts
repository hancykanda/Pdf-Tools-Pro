/**
 * Types for the portal checklist content store
 * (`content/cv/portal-checklists/{portal}.json`).
 *
 * Pure types — safe to import from client components. The server-only loader
 * and the accuracy validator live in `./content`.
 */
import type { CvCountry, CvLocale } from '@/lib/cv/countries';

/** A string written in every locale a portal publishes. */
export type LocalizedByLocale = Partial<Record<CvLocale, string>>;

/** One tickable checklist item. Every item must cite an official source. */
export interface PortalChecklistItem {
  /** Stable, unique, kebab-case id (also the localStorage key component). */
  id: string;
  /** Id of the section this item belongs to (see `PortalChecklistCopy.sections`). */
  section: string;
  /** True when the applicant cannot submit without it. */
  required: boolean;
  /** Official government domain the statement was read on. */
  sourceUrl: string;
  /** ISO date (`YYYY-MM-DD`) the source was last read. */
  lastVerified: string;
  label: LocalizedByLocale;
  help: LocalizedByLocale;
}

/**
 * FAQ entry. It lives inside a locale's copy, so `q` and `a` are already
 * written in that locale (no nested locale map).
 */
export interface PortalChecklistFaq {
  q: string;
  a: string;
  /** Official government domain the answer was read on. */
  sourceUrl: string;
  lastVerified?: string;
}

export interface PortalChecklistSection {
  id: string;
  heading: string;
}

/** Page copy for one `(country, locale)` pair. */
export interface PortalChecklistCopy {
  title: string;
  seoDescription: string;
  intro: string;
  /** Accuracy-policy note rendered under the intro. */
  accuracyNote: string;
  checklistHeading: string;
  /** `{done}` / `{total}` placeholders are filled by the checklist component. */
  progressLabel: string;
  resetLabel: string;
  allDoneLabel: string;
  requiredLabel: string;
  recommendedLabel: string;
  sourceLabel: string;
  /** `{date}` placeholder is filled with the item's `lastVerified`. */
  verifiedLabel: string;
  openPortalLabel: string;
  howToHeading: string;
  faqHeading: string;
  relatedHeading: string;
  sections: PortalChecklistSection[];
  faqs: PortalChecklistFaq[];
  howToSteps: string[];
}

export interface PortalChecklistFile {
  portal: string;
  country: CvCountry;
  /** Display name of the portal or authority. */
  name: string;
  /** Authority that runs the portal. */
  authority: string;
  /** Official home page of the portal (official domain). */
  officialUrl: string;
  /** ISO date the content was last checked against the official sources. */
  lastVerified: string;
  localized: Partial<Record<CvCountry, Partial<Record<CvLocale, PortalChecklistCopy>>>>;
  items: PortalChecklistItem[];
}
