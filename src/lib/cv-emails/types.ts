/**
 * Content schema for /cv/[country]/application-emails/[job].
 *
 * All localized prose lives in `content/cv/application-emails/{job}.json`
 * under `localized[country][locale]` — components only ever render what the
 * JSON provides. Placeholders in `bodyTemplate`, `subjectLines` and
 * `followUp.{subject,body}` use the double-brace form `{{key}}`; the key names
 * are resolved by `emailFieldSpecs()` in `fields.ts`.
 */
import type { CvCountry, CvLocale } from '@/lib/cv/countries';

export interface EmailFaqItem {
  q: string;
  a: string;
}

/** One row of the attachment checklist. */
export interface AttachmentItem {
  /** The file to attach, e.g. "Updated CV as a PDF". */
  file: string;
  /** Why it matters — file size/format limits always defer to the official advert. */
  note: string;
}

/** Follow-up guidance plus a ready-to-send follow-up email. */
export interface FollowUpContent {
  /** When to follow up (2–4 bullets). */
  timing: string[];
  /** Follow-up subject line; may contain `{{placeholders}}`. */
  subject: string;
  /** Short follow-up body; may contain `{{placeholders}}`. */
  body: string;
}

export interface ApplicationEmailContent {
  /** Page <h1>. */
  title: string;
  /** 2–3 landing intro paragraphs (indexable prose). */
  description: string[];
  /** Metadata title (without the brand suffix). */
  metaTitle: string;
  /** Metadata description (≈140–160 characters). */
  metaDescription: string;
  /** ≥4 ready-made subject lines, localized, usually with `{{position}}`. */
  subjectLines: string[];
  /** Full email body with `{{placeholders}}` for the composer to fill. */
  bodyTemplate: string;
  /** Attachment checklist (≥4 rows). */
  attachments: AttachmentItem[];
  /** Follow-up timing + a ready follow-up email. */
  followUp: FollowUpContent;
  /** ≥3 Q&A pairs, mirrored into FAQPage JSON-LD. */
  faq: EmailFaqItem[];
  /** ≥4 writing/sending tips. */
  tips: string[];
}

export interface ApplicationEmailFile {
  localized: Partial<Record<CvCountry, Partial<Record<CvLocale, ApplicationEmailContent>>>>;
}
