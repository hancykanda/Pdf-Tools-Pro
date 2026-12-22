/**
 * Shapes of the JSON content under content/cv/templates/ (owned by the
 * templates sub-agent). Authoring sources live at
 * `templates/{slug}/{country}/{locale}.json` and are consolidated into
 * `templates/{slug}.json` under `localized[country][locale]` so that
 * `hasCvContent`, `listTemplateSlugs` and `sitemap.ts` share one contract.
 * Pages render ONLY when publishable localized prose exists.
 */
import type { CvLocale } from './types';

/** Entry in content/cv/templates/index.json (used by the builder selector). */
export interface TemplateIndexEntry {
  slug: string;
  premium: boolean;
  atsFriendly: boolean;
  photo: boolean;
  twoColumn: boolean;
  roles: string[];
  name: Record<CvLocale, string>;
  description: Record<CvLocale, string>;
}

export interface TemplateIndex {
  templates: TemplateIndexEntry[];
}

/** Consolidated per-template content: templates/{slug}.json */
export interface TemplateContentIndex {
  slug: string;
  localized: Partial<Record<string, Partial<Record<CvLocale, TemplateContent>>>>;
}

/** Per-template localized page content (authoring source and embedded value). */
export interface TemplateContent {
  name: string;
  /** SEO title (bare, without the site brand). */
  title: string;
  /** Meta description. */
  description: string;
  intro: string;
  overview: string[];
  /** Country-specific conventions (portal, photo, referees…). */
  countryNote: string[];
  suits: string[];
  tips: string[];
  mistakes: string[];
  atsNotes: string;
  roles: string[];
  howTo: {
    name: string;
    description: string;
    steps: { name: string; text: string }[];
  };
  /** Localized section headings / button labels for the template page. */
  ui: {
    useTemplate: string;
    overview: string;
    suits: string;
    tips: string;
    mistakes: string;
    atsNotes: string;
    related: string;
    sample: string;
    roles: string;
  };
}