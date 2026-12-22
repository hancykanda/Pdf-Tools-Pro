/**
 * CV UI chrome strings and checker wordlists per language.
 *
 * Locale JSON is imported statically so both server and client components can
 * read it without a fetch. Server code that needs the same data can also use
 * `localeContent()` from `./content`.
 */
import type { CvLocale } from './countries';
import type { CvTool } from './urls';
import en from '../../../content/cv/locales/en.json';
import sw from '../../../content/cv/locales/sw.json';
import fr from '../../../content/cv/locales/fr.json';

export interface CvToolCopy {
  name: string;
  description: string;
}

export interface CvLocaleUi {
  sectionTitle: string;
  breadcrumbHome: string;
  switcher: {
    label: string;
    country: string;
    language: string;
    auto: string;
  };
  toolNav: {
    label: string;
  };
  hub: {
    title: string;
    intro: string;
    detected: string;
    defaultNote: string;
    countriesHeading: string;
    toolsHeading: string;
    resourcesHeading: string;
    jobsLink: string;
    toolsLink: string;
    creditsLink: string;
  };
  tools: Record<CvTool, CvToolCopy>;
  premium: {
    badge: string;
    note: string;
    cta: string;
  };
  buttons: {
    openTool: string;
    useTemplate: string;
    readGuide: string;
  };
}

export interface CvLocaleFile {
  locale: CvLocale;
  ui: CvLocaleUi;
  /** Checker wordlists: frequent CV words in this language. */
  commonWords: string[];
  /** Checker wordlists: misspelling → correct spelling. */
  misspellings: Record<string, string>;
}

const LOCALE_FILES: Record<CvLocale, CvLocaleFile> = {
  en: en as CvLocaleFile,
  sw: sw as CvLocaleFile,
  fr: fr as CvLocaleFile,
};

export function localeFile(locale: CvLocale): CvLocaleFile {
  return LOCALE_FILES[locale];
}

export function cvUi(locale: CvLocale): CvLocaleUi {
  return LOCALE_FILES[locale].ui;
}

/** Replaces `{key}` placeholders in a UI string. Unknown keys are left as-is. */
export function fillTemplate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in vars ? vars[key] : match));
}
