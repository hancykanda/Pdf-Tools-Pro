/**
 * Shared types for the CV template registry, builder and renderers.
 * Country/locale unions come from the shared CV framework contract.
 */
import type { CvCountry, CvLocale } from '@/lib/cv/countries';

export type { CvCountry, CvLocale };

export type CvPaper = 'a4' | 'letter';
export type CvFont = 'sans' | 'serif' | 'modern' | 'classic';

export interface CvExperience {
  role: string;
  employer: string;
  location?: string;
  start: string;
  end: string;
  bullets: string[];
}

export interface CvEducation {
  qualification: string;
  institution: string;
  location?: string;
  start: string;
  end: string;
  details?: string;
}

export interface CvReferee {
  name: string;
  title: string;
  organization: string;
  phone: string;
  email: string;
}

export interface CvCertification {
  name: string;
  issuer: string;
  year: string;
}

export interface CvLanguage {
  name: string;
  level: string;
}

export interface CvData {
  fullName: string;
  jobTitle?: string;
  email: string;
  phone: string;
  address?: string;
  website?: string;
  linkedin?: string;
  /** Optional photo as a client-side data URL (never uploaded to storage). */
  photo?: string;
  /** Registration / licence number (TSC, nursing council, driving licence…). */
  registrationNumber?: string;
  dateOfBirth?: string;
  maritalStatus?: string;
  nationality?: string;
  summary?: string;
  experience: CvExperience[];
  education: CvEducation[];
  skills: string[];
  languages?: CvLanguage[];
  certifications?: CvCertification[];
  referees?: CvReferee[];
}

export interface CvRenderOptions {
  country: CvCountry;
  locale: CvLocale;
  /** Accent colour as a hex string, e.g. '#1f4e79'. */
  palette?: string;
  font?: CvFont;
  paper?: CvPaper;
}

export interface CvTemplateMeta {
  slug: string;
  name: string;
  description: string;
  roles: string[];
  atsFriendly: boolean;
  photo: boolean;
  twoColumn: boolean;
  premium: boolean;
  /** Layout provenance: 'reactive-resume' (MIT, adapted) or 'original'. */
  source: 'reactive-resume' | 'original';
}

export interface CvTemplate extends CvTemplateMeta {
  /** Pure function: returns a complete, print-ready HTML document string. */
  renderCvHtml: (data: CvData, options: CvRenderOptions) => string;
}

/** Localized prose helper used by sample builders and content. */
export type LString = Record<CvLocale, string>;

export const EMPTY_CV_DATA: CvData = {
  fullName: '',
  email: '',
  phone: '',
  experience: [],
  education: [],
  skills: [],
};

export function emptyExperience(): CvExperience {
  return { role: '', employer: '', location: '', start: '', end: '', bullets: [''] };
}

export function emptyEducation(): CvEducation {
  return { qualification: '', institution: '', location: '', start: '', end: '', details: '' };
}

export function emptyReferee(): CvReferee {
  return { name: '', title: '', organization: '', phone: '', email: '' };
}

export function emptyCertification(): CvCertification {
  return { name: '', issuer: '', year: '' };
}