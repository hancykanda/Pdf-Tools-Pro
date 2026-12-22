/**
 * Content schema for /cv/[country]/application-letter and
 * /cv/[country]/reference-letter.
 *
 * All country/language prose lives in `content/cv/letters/{kind}/{country}/{locale}.json`
 * — components only ever render what the JSON provides.
 */

export type LetterKind = 'application' | 'reference';

/** Addressing conventions for one (country, locale) pair. */
export interface LetterAddressing {
  /** Primary recipient prefix, e.g. "YAH:", "Kwa:", "À l'attention de :". */
  salutationLabel: string;
  /** Optional alternative prefixes offered next to the primary one. */
  salutationLabels?: string[];
  /** Label printed before the date, e.g. "Tarehe:", "Date:". */
  dateLabel?: string;
  /** Display date pattern for this locale ("DD/MM/YYYY", "YYYY-MM-DD", …). */
  dateFormat: string;
  /** Default salutation when the recipient is unnamed, e.g. "Mheshimiwa,". */
  greetingDefault: string;
  /** Salutation used when the user supplies a name; may contain {{greetingName}}. */
  greetingNamed: string;
  /** Line printed above the signature, e.g. "Yako waaminifu,". */
  signatureLabel: string;
}

/** One job type (application) or referee relationship type (reference). */
export interface LetterTypeEntry {
  label: string;
  /** ≥2 ready subject lines, fully localized including any "OMBASHO:" prefix. */
  subjectLines: string[];
  /** ≥2 opening paragraphs. */
  openings: string[];
  /** 3–4 middle paragraphs. May use {{placeholders}}. */
  bodyParagraphs: string[];
  /** 1–2 closing paragraphs. */
  closings: string[];
  /** 3–5 localized writing tips for this letter type. */
  tips: string[];
}

export interface LetterFaqItem {
  q: string;
  a: string;
}

export interface LetterUi {
  headings: {
    type: string;
    sender: string;
    recipient: string;
    /** Job details section (application letters only). */
    job?: string;
    /** Candidate details section (reference letters only). */
    candidate?: string;
    preview: string;
    letterhead: string;
    accent: string;
    tips: string;
    faq: string;
    related: string;
  };
  /** Form field labels keyed by field name (see FIELD_KEYS in build.ts). */
  fields: Record<string, string>;
  help: {
    editNote: string;
    staleNote: string;
    regenerate: string;
    keepEdits: string;
    variant: string;
    authorityHint: string;
  };
  buttons: {
    copy: string;
    print: string;
    pdf: string;
    docx: string;
    copied: string;
    pdfBusy: string;
    docxBusy: string;
    failed: string;
  };
  premium: {
    badge: string;
    upgradeTitle: string;
    upgradeBody: string;
    upgradeCta: string;
  };
  letterheads: {
    classic: string;
    modern: string;
    minimal: string;
  };
  links: {
    templates: string;
    checker: string;
    jobs: string;
    siblingTool: string;
  };
}

interface LetterContentBase {
  kind: LetterKind;
  /** Page <h1> and metadata title. */
  title: string;
  /** Meta description (≈150 chars). */
  seoDescription: string;
  /** 2–3 landing intro paragraphs (indexable prose). */
  intro: string[];
  /** Localized authority / portal names, e.g. ["Ajira", "TSC"]. */
  authorities: string[];
  addressing: LetterAddressing;
  /** Sample values pre-filled in the form so the preview reads as a real letter. */
  samples: Record<string, string>;
  ui: LetterUi;
  faq: LetterFaqItem[];
}

export interface ApplicationContent extends LetterContentBase {
  kind: 'application';
  jobTypes: Record<string, LetterTypeEntry>;
}

export interface ReferenceContent extends LetterContentBase {
  kind: 'reference';
  letterTypes: Record<string, LetterTypeEntry>;
}

export type LetterContent = ApplicationContent | ReferenceContent;

/** Pick the type map regardless of kind. */
export function letterTypeMap(content: LetterContent): Record<string, LetterTypeEntry> {
  return content.kind === 'application'
    ? (content as ApplicationContent).jobTypes
    : (content as ReferenceContent).letterTypes;
}

/** JSON path (relative to `content/cv/`) for one letter content file. */
export function letterContentPath(kind: LetterKind, country: string, locale: string): string {
  return `letters/${kind}/${country}/${locale}.json`;
}
