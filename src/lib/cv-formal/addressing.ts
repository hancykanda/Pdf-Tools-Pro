/**
 * Addressing conventions for formal letters, per (country, locale).
 *
 * Pure data, client-safe. Kept separate from `COUNTRY_CONFIG` because formal
 * letters (resignation, school, complaint, …) use slightly different recipient
 * prefixes and sign-offs than job applications. Values follow the same
 * conventions as the Phase-1 letter tools (`YAH:` for Swahili, `ATTENTION:` /
 * `TO:` for English, `À l'attention de :` for French).
 */
import { COUNTRY_CONFIG, type CvCountry, type CvLocale } from '@/lib/cv/countries';

export interface FormalAddressing {
  /** Prefix printed before the recipient line, e.g. "YAH:", "ATTENTION:". */
  salutationLabel: string;
  /** Label printed before the date; empty when the locale omits it. */
  dateLabel: string;
  /** Display date pattern for the country ("DD/MM/YYYY", "YYYY-MM-DD", …). */
  dateFormat: string;
  /** Salutation when the recipient is unnamed. */
  greetingDefault: string;
  /** Salutation when the user supplies a name; may contain {{greetingName}}. */
  greetingNamed: string;
  /** Line above the signature block. */
  signatureLabel: string;
}

const SW: Pick<FormalAddressing, 'salutationLabel' | 'dateLabel' | 'greetingDefault' | 'greetingNamed' | 'signatureLabel'> = {
  salutationLabel: 'YAH:',
  dateLabel: 'Tarehe:',
  greetingDefault: 'Mheshimiwa,',
  greetingNamed: 'Mheshimiwa {{greetingName}},',
  signatureLabel: 'Kwa heshima,',
};

const EN: Pick<FormalAddressing, 'salutationLabel' | 'dateLabel' | 'greetingDefault' | 'greetingNamed' | 'signatureLabel'> = {
  salutationLabel: 'ATTENTION:',
  dateLabel: 'Date:',
  greetingDefault: 'Dear Sir/Madam,',
  greetingNamed: 'Dear {{greetingName}},',
  signatureLabel: 'Yours faithfully,',
};

const FR: Pick<FormalAddressing, 'salutationLabel' | 'dateLabel' | 'greetingDefault' | 'greetingNamed' | 'signatureLabel'> = {
  salutationLabel: "À l'attention de :",
  dateLabel: '',
  greetingDefault: 'Madame, Monsieur,',
  greetingNamed: 'Madame {{greetingName}},',
  signatureLabel: 'Veuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
};

/** Locale-level defaults; country overrides are applied on top. */
const BY_LOCALE: Record<CvLocale, typeof SW> = { sw: SW, en: EN, fr: FR };

/**
 * Country-specific tweaks. Swahili letters in Tanzania and Kenya keep `YAH:`
 * (the standard "your good self" addressing line); Rwandan French letters are
 * headed with the city and "le" date form.
 */
const COUNTRY_OVERRIDE: Partial<Record<CvCountry, Partial<Record<CvLocale, Partial<typeof SW>>>>> = {
  rw: {
    fr: { dateLabel: 'Kigali, le' },
    en: { dateLabel: 'Kigali,' },
  },
  ke: {
    en: { salutationLabel: 'TO:' },
  },
  tz: {
    en: { salutationLabel: 'TO:' },
  },
  za: {
    en: { greetingDefault: 'Dear Sir/Madam,' },
  },
  intl: {
    en: { greetingDefault: 'Dear Hiring Manager,', greetingNamed: 'Dear {{greetingName}},' },
    sw: { greetingDefault: 'Mheshimiwa,', signatureLabel: 'Kwa heshima,' },
  },
};

/** Sign-off used when the letter is addressed to a named person. */
const NAMED_CLOSE: Partial<Record<CvLocale, string>> = {
  en: 'Yours sincerely,',
  sw: 'Yako mtiifu,',
  fr: 'Veuillez agréer, Madame {{greetingName}}, l’expression de mes salutations distinguées.',
};

export function formalAddressing(country: CvCountry, locale: CvLocale): FormalAddressing {
  const base = BY_LOCALE[locale] ?? EN;
  const override = COUNTRY_OVERRIDE[country]?.[locale] ?? {};
  const merged: FormalAddressing = {
    ...base,
    ...override,
    dateFormat: COUNTRY_CONFIG[country]?.dateFormat ?? 'DD/MM/YYYY',
  };
  return merged;
}

/** Complimentary close for a named recipient (used by the editor preview). */
export function namedClose(locale: CvLocale): string {
  return NAMED_CLOSE[locale] ?? EN.signatureLabel;
}
