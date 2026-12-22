/**
 * CV tools: country and language registry.
 *
 * Pure, client-safe data. Client components may import from this file, but
 * must never import server-only modules (content, detect, premium) from here.
 */

export const CV_COUNTRIES = ['tz', 'ke', 'ug', 'rw', 'ng', 'za', 'intl'] as const;
export type CvCountry = (typeof CV_COUNTRIES)[number];

export const CV_LOCALES = ['en', 'sw', 'fr'] as const;
export type CvLocale = (typeof CV_LOCALES)[number];

export type CvConvention = 'expected' | 'optional' | 'discouraged';

export interface CvCountryConfig {
  code: CvCountry;
  name: string;
  iso2: string;
  defaultLocale: CvLocale;
  locales: readonly CvLocale[];
  paper: 'A4' | 'Letter';
  dateFormat: string;
  dateExample: string;
  cv: {
    photo: CvConvention;
    photoNote: string;
    dob: CvConvention;
    maritalStatus: CvConvention;
    referees: CvConvention;
    lengthPages: { min: number; max: number };
    typicalSections: string[];
    extraFields: string[];
  };
  letter: {
    /** Subject line. `{position}` is replaced with the job title. */
    addressing: Record<CvLocale, string>;
    greeting: Record<CvLocale, string>;
    closing: Record<CvLocale, string>;
    authority: string;
    authorityNote: string;
  };
  portal: {
    name: string;
    /** Guideline only. Portals change their limits, so verify before relying on it. */
    maxUploadMb: number;
    note: string;
  };
  photoSize: {
    widthPx: number;
    heightPx: number;
    widthMm: number;
    heightMm: number;
    label: string;
    background: string;
  };
}

const PASSPORT_PHOTO = {
  widthPx: 413,
  heightPx: 531,
  widthMm: 35,
  heightMm: 45,
} as const;

export const COUNTRY_CONFIG: Record<CvCountry, CvCountryConfig> = {
  tz: {
    code: 'tz',
    name: 'Tanzania',
    iso2: 'TZ',
    defaultLocale: 'sw',
    locales: ['sw', 'en'],
    paper: 'A4',
    dateFormat: 'DD/MM/YYYY',
    dateExample: '22/12/2026',
    cv: {
      photo: 'expected',
      photoNote:
        'A passport-size photo is commonly requested on public-sector and many private application forms. Check the advert and attach one if it asks.',
      dob: 'expected',
      maritalStatus: 'expected',
      referees: 'expected',
      lengthPages: { min: 2, max: 3 },
      typicalSections: [
        'Personal details',
        'Career objective',
        'Education',
        'Professional certificates',
        'Work experience',
        'Languages and computer skills',
        'Referees',
      ],
      extraFields: ['Date of birth', 'Marital status', 'Passport-size photo', 'Nationality'],
    },
    letter: {
      addressing: {
        sw: 'YAH: OMBI LA KAZI YA {position}',
        en: 'RE: APPLICATION FOR THE POST OF {position}',
        fr: 'OBJET : CANDIDATURE AU POSTE DE {position}',
      },
      greeting: {
        sw: 'Ndugu Afisa Utumishi,',
        en: 'Dear Sir/Madam,',
        fr: 'Madame, Monsieur,',
      },
      closing: {
        sw: 'Wako mtiifu,',
        en: 'Yours faithfully,',
        fr: 'Veuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
      },
      authority: 'Public Service Recruitment Secretariat (Ajira Portal)',
      authorityNote:
        'Public-sector posts are applied for through the Ajira Portal. Quote the exact post title and reference number from the advert in the YAH: line.',
    },
    portal: {
      name: 'Ajira Portal',
      maxUploadMb: 2,
      note: 'Guideline only: keep each uploaded file (CV and certificates) under about 2 MB. Check the live portal for the current limit.',
    },
    photoSize: {
      ...PASSPORT_PHOTO,
      label: 'Passport 35 × 45 mm (413 × 531 px at 300 DPI)',
      background: 'White or light grey, plain',
    },
  },
  ke: {
    code: 'ke',
    name: 'Kenya',
    iso2: 'KE',
    defaultLocale: 'en',
    locales: ['en', 'sw'],
    paper: 'A4',
    dateFormat: 'DD/MM/YYYY',
    dateExample: '22/12/2026',
    cv: {
      photo: 'optional',
      photoNote:
        'A photo is optional on most applications. Include a recent passport-size photo only if the advert or form asks for one.',
      dob: 'optional',
      maritalStatus: 'optional',
      referees: 'expected',
      lengthPages: { min: 2, max: 3 },
      typicalSections: [
        'Personal details',
        'Professional summary',
        'Education and qualifications',
        'Professional registration',
        'Work experience',
        'Co-curricular activities',
        'Referees',
      ],
      extraFields: ['TSC number (teachers)', 'KCSE grade (where relevant)', 'National ID number (if requested)'],
    },
    letter: {
      addressing: {
        sw: 'YAH: MAOMBI YA KAZI YA {position}',
        en: 'RE: APPLICATION FOR THE POST OF {position}',
        fr: 'OBJET : CANDIDATURE AU POSTE DE {position}',
      },
      greeting: {
        sw: 'Ndugu Mwenyekiti,',
        en: 'Dear Sir/Madam,',
        fr: 'Madame, Monsieur,',
      },
      closing: {
        sw: 'Wako mtiifu,',
        en: 'Yours faithfully,',
        fr: 'Veuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
      },
      authority: 'Public Service Commission (PSC) and Teachers Service Commission (TSC)',
      authorityNote:
        'Teaching posts ask for your TSC number, so include it on the first page. Other public-service posts go through the PSC.',
    },
    portal: {
      name: 'TSC and PSC online portals',
      maxUploadMb: 2,
      note: 'Guideline only: many government portals accept PDFs up to about 2 MB. Confirm the limit on the portal you use.',
    },
    photoSize: {
      ...PASSPORT_PHOTO,
      label: 'Passport 35 × 45 mm (413 × 531 px at 300 DPI)',
      background: 'White, plain',
    },
  },
  ug: {
    code: 'ug',
    name: 'Uganda',
    iso2: 'UG',
    defaultLocale: 'en',
    locales: ['en', 'sw'],
    paper: 'A4',
    dateFormat: 'DD/MM/YYYY',
    dateExample: '22/12/2026',
    cv: {
      photo: 'optional',
      photoNote:
        'A photo is optional on most applications. Add one only when the advert asks for it.',
      dob: 'optional',
      maritalStatus: 'optional',
      referees: 'expected',
      lengthPages: { min: 2, max: 3 },
      typicalSections: [
        'Personal details',
        'Profile',
        'Education',
        'Professional training',
        'Work experience',
        'Referees',
      ],
      extraFields: ['Nationality', 'National ID number (if requested)'],
    },
    letter: {
      addressing: {
        sw: 'YAH: MAOMBI YA KAZI YA {position}',
        en: 'RE: APPLICATION FOR THE POST OF {position}',
        fr: 'OBJET : CANDIDATURE AU POSTE DE {position}',
      },
      greeting: {
        sw: 'Ndugu Mwenyekiti,',
        en: 'Dear Sir/Madam,',
        fr: 'Madame, Monsieur,',
      },
      closing: {
        sw: 'Wako mtiifu,',
        en: 'Yours faithfully,',
        fr: 'Veuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
      },
      authority: 'Public Service Commission (PSC)',
      authorityNote:
        'Government posts are advertised through the PSC and local-government notices. Quote the exact post title and reference number from the advert.',
    },
    portal: {
      name: 'PSC and employer portals',
      maxUploadMb: 2,
      note: 'Guideline only: keep files text-searchable PDFs under about 2 MB. Confirm current upload rules on the portal.',
    },
    photoSize: {
      ...PASSPORT_PHOTO,
      label: 'Passport 35 × 45 mm (413 × 531 px at 300 DPI)',
      background: 'White, plain',
    },
  },
  rw: {
    code: 'rw',
    name: 'Rwanda',
    iso2: 'RW',
    defaultLocale: 'fr',
    locales: ['fr', 'en', 'sw'],
    paper: 'A4',
    dateFormat: 'DD/MM/YYYY',
    dateExample: '22/12/2026',
    cv: {
      photo: 'optional',
      photoNote:
        'Often requested on public-sector and some private application forms. Include a recent passport-size photo if the advert or form asks for one.',
      dob: 'optional',
      maritalStatus: 'optional',
      referees: 'optional',
      lengthPages: { min: 2, max: 3 },
      typicalSections: [
        'Personal details',
        'Profile',
        'Education',
        'Work experience',
        'Skills',
        'Languages',
        'References',
      ],
      extraFields: ['Nationality', 'Languages (Kinyarwanda, French, English)'],
    },
    letter: {
      addressing: {
        sw: 'YAH: MAOMBI YA KAZI YA {position}',
        en: 'RE: APPLICATION FOR THE POST OF {position}',
        fr: 'OBJET : Candidature au poste de {position}',
      },
      greeting: {
        sw: 'Ndugu Afisa,',
        en: 'Dear Sir/Madam,',
        fr: 'Madame, Monsieur,',
      },
      closing: {
        sw: 'Wako mtiifu,',
        en: 'Yours faithfully,',
        fr: 'Veuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
      },
      authority: 'MIFOTRA (Ministry of Public Service and Labour)',
      authorityNote:
        'Public posts are advertised by MIFOTRA and the hiring institution. French is the default for most Rwandan public-sector letters; follow the language of the advert.',
    },
    portal: {
      name: 'MIFOTRA and institution job adverts',
      maxUploadMb: 2,
      note: 'Guideline only: confirm the upload size in the advert or application instructions.',
    },
    photoSize: {
      ...PASSPORT_PHOTO,
      label: 'Passport 35 × 45 mm (413 × 531 px at 300 DPI)',
      background: 'White, plain',
    },
  },
  ng: {
    code: 'ng',
    name: 'Nigeria',
    iso2: 'NG',
    defaultLocale: 'en',
    locales: ['en'],
    paper: 'A4',
    dateFormat: 'DD/MM/YYYY',
    dateExample: '22/12/2026',
    cv: {
      photo: 'optional',
      photoNote:
        'Common on older CV formats, but most private-sector employers now omit it. Include one only when asked.',
      dob: 'discouraged',
      maritalStatus: 'discouraged',
      referees: 'optional',
      lengthPages: { min: 2, max: 3 },
      typicalSections: [
        'Personal details',
        'Career objective',
        'Education',
        'Professional qualifications',
        'Work experience',
        'Skills',
        'NYSC',
        'Referees',
      ],
      extraFields: ['NYSC discharge certificate or status', 'Professional registration number (where applicable)'],
    },
    letter: {
      addressing: {
        sw: 'RE: APPLICATION FOR THE POST OF {position}',
        en: 'RE: APPLICATION FOR THE POST OF {position}',
        fr: 'RE: APPLICATION FOR THE POST OF {position}',
      },
      greeting: {
        sw: 'Dear Sir/Madam,',
        en: 'Dear Sir/Madam,',
        fr: 'Dear Sir/Madam,',
      },
      closing: {
        sw: 'Yours faithfully,',
        en: 'Yours faithfully,',
        fr: 'Yours faithfully,',
      },
      authority: 'Federal Civil Service Commission (public posts) and private employers',
      authorityNote:
        'Most vacancies are with private employers. Address the letter to the named recruitment manager where the advert gives one.',
    },
    portal: {
      name: 'Employer and recruitment portals',
      maxUploadMb: 2,
      note: 'Guideline only: recruiters usually accept PDF or Word files. Keep the file under about 2 MB and check the advert.',
    },
    photoSize: {
      ...PASSPORT_PHOTO,
      label: 'Passport 35 × 45 mm (413 × 531 px at 300 DPI)',
      background: 'White, plain',
    },
  },
  za: {
    code: 'za',
    name: 'South Africa',
    iso2: 'ZA',
    defaultLocale: 'en',
    locales: ['en'],
    paper: 'A4',
    dateFormat: 'YYYY-MM-DD',
    dateExample: '2026-12-22',
    cv: {
      photo: 'discouraged',
      photoNote:
        'Under the Employment Equity Act, employers generally do not need a photo. Leave it out unless the employer specifically asks.',
      dob: 'discouraged',
      maritalStatus: 'discouraged',
      referees: 'optional',
      lengthPages: { min: 2, max: 3 },
      typicalSections: [
        'Contact details',
        'Profile',
        'Work experience',
        'Education and training',
        'Skills',
        'Achievements',
        'References available on request',
      ],
      extraFields: ['Driver’s licence (if relevant to the role)', 'Right-to-work status (if relevant)'],
    },
    letter: {
      addressing: {
        sw: 'RE: APPLICATION FOR {position}',
        en: 'RE: APPLICATION FOR {position}',
        fr: 'RE: APPLICATION FOR {position}',
      },
      greeting: {
        sw: 'Dear Sir/Madam,',
        en: 'Dear Sir/Madam,',
        fr: 'Dear Sir/Madam,',
      },
      closing: {
        sw: 'Yours faithfully,',
        en: 'Yours faithfully,',
        fr: 'Yours faithfully,',
      },
      authority: 'Employers and recruitment agencies (DPSA for public-service posts)',
      authorityNote:
        'Many employers quote a reference number. Put it in the subject line. Use “Yours faithfully” for an unnamed recipient and “Yours sincerely” once you know the name.',
    },
    portal: {
      name: 'Employer portals and job sites',
      maxUploadMb: 2,
      note: 'Guideline only: most job sites accept PDF or DOCX. Check the listing for the upload limit.',
    },
    photoSize: {
      ...PASSPORT_PHOTO,
      label: 'Passport 35 × 45 mm (413 × 531 px at 300 DPI)',
      background: 'White or light grey, plain',
    },
  },
  intl: {
    code: 'intl',
    name: 'International',
    iso2: '',
    defaultLocale: 'en',
    locales: ['en', 'sw', 'fr'],
    paper: 'A4',
    dateFormat: 'DD Month YYYY',
    dateExample: '22 December 2026',
    cv: {
      photo: 'discouraged',
      photoNote:
        'Leave out a photo unless the employer asks for one. Many employers and countries treat photos as a bias risk.',
      dob: 'discouraged',
      maritalStatus: 'discouraged',
      referees: 'optional',
      lengthPages: { min: 1, max: 2 },
      typicalSections: [
        'Summary',
        'Core skills',
        'Experience',
        'Education',
        'Certifications',
        'Projects',
        'References available on request',
      ],
      extraFields: [],
    },
    letter: {
      addressing: {
        sw: 'YAH: MAOMBI YA {position}',
        en: 'RE: APPLICATION FOR {position}',
        fr: 'OBJET : CANDIDATURE AU POSTE DE {position}',
      },
      greeting: {
        sw: 'Ndugu Meneja wa Kuajiri,',
        en: 'Dear Hiring Manager,',
        fr: 'Madame, Monsieur,',
      },
      closing: {
        sw: 'Wako mtiifu,',
        en: 'Yours sincerely,',
        fr: 'Veuillez agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
      },
      authority: 'The hiring employer (no national portal)',
      authorityNote:
        'Use the employer’s name and the exact job title from the listing. Keep the CV to one or two pages.',
    },
    portal: {
      name: 'Employer or international job board',
      maxUploadMb: 5,
      note: 'Guideline only: most international boards accept PDF files up to about 5 MB. Check the listing.',
    },
    photoSize: {
      ...PASSPORT_PHOTO,
      label: 'Passport 35 × 45 mm (413 × 531 px at 300 DPI)',
      background: 'White, plain',
    },
  },
};

/**
 * Adding a language: add its code to CV_LOCALES, add a LOCALE_CONFIG entry,
 * then drop content/cv/locales/<code>.json (for example Portuguese `pt` or
 * Arabic `ar`). Components read locales from data, so they need no changes.
 * Only locales listed in a country's `locales` are offered for that country.
 */
export const LOCALE_CONFIG: Record<
  CvLocale,
  { label: string; nativeLabel: string; htmlLang: string; wordlistNote: string }
> = {
  en: {
    label: 'English',
    nativeLabel: 'English',
    htmlLang: 'en',
    wordlistNote: 'English wordlist for the CV checker: common CV words and frequent misspellings.',
  },
  sw: {
    label: 'Swahili',
    nativeLabel: 'Kiswahili',
    htmlLang: 'sw',
    wordlistNote: 'Kiswahili wordlist for the CV checker: standard CV vocabulary and frequent misspellings.',
  },
  fr: {
    label: 'French',
    nativeLabel: 'Français',
    htmlLang: 'fr',
    wordlistNote: 'French wordlist for the CV checker: standard CV vocabulary and frequent misspellings.',
  },
};

export function isCvCountry(value: unknown): value is CvCountry {
  return typeof value === 'string' && (CV_COUNTRIES as readonly string[]).includes(value);
}

export function isCvLocale(value: unknown): value is CvLocale {
  return typeof value === 'string' && (CV_LOCALES as readonly string[]).includes(value);
}

/** Maps an ISO 3166-1 alpha-2 code to a launch country. Unknown codes fall back to `intl`. */
export function countryFromIso2(code: string | null | undefined): CvCountry {
  const upper = (code || '').trim().toUpperCase();
  const match = CV_COUNTRIES.find((c) => COUNTRY_CONFIG[c].iso2 === upper);
  return match ?? 'intl';
}

/** Resolves a URL slug such as `tz` to a launch country, or null when unknown. */
export function countryFromSlug(slug: string | null | undefined): CvCountry | null {
  const lower = (slug || '').trim().toLowerCase();
  return isCvCountry(lower) ? lower : null;
}

export function defaultLocaleFor(country: CvCountry): CvLocale {
  return COUNTRY_CONFIG[country].defaultLocale;
}

/** Returns `requested` when the country supports it, otherwise the country default. */
export function pickLocale(country: CvCountry, requested?: string | null): CvLocale {
  const locales = COUNTRY_CONFIG[country].locales as readonly string[];
  if (isCvLocale(requested) && locales.includes(requested)) return requested;
  return COUNTRY_CONFIG[country].defaultLocale;
}
