/**
 * Application-email job catalogue metadata. Pure and client-safe.
 *
 * The seven launch jobs are listed first in a stable order. The label and
 * description are page chrome (they mirror what the guide is about); the
 * substantive, country-specific advice always comes from the JSON content.
 */
import type { CvCountry, CvLocale } from '@/lib/cv/countries';

export const EMAIL_JOBS = [
  'teacher',
  'government',
  'bank',
  'ngo',
  'driver',
  'graduate-trainee',
  'internship',
] as const;

export type EmailJob = (typeof EMAIL_JOBS)[number];

export const JOB_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

export function isEmailJob(value: unknown): value is EmailJob {
  return typeof value === 'string' && (EMAIL_JOBS as readonly string[]).includes(value);
}

export function isJobSlug(value: unknown): value is string {
  return typeof value === 'string' && JOB_SLUG_RE.test(value);
}

export function humaniseJob(slug: string): string {
  return slug
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

const COUNTRY_NAMES: Record<CvCountry, Record<CvLocale, string>> = {
  tz: { en: 'Tanzania', sw: 'Tanzania', fr: 'Tanzanie' },
  ke: { en: 'Kenya', sw: 'Kenya', fr: 'Kenya' },
  ug: { en: 'Uganda', sw: 'Uganda', fr: 'Ouganda' },
  rw: { en: 'Rwanda', sw: 'Rwanda', fr: 'Rwanda' },
  ng: { en: 'Nigeria', sw: 'Nigeria', fr: 'Nigéria' },
  za: { en: 'South Africa', sw: 'Afrika Kusini', fr: 'Afrique du Sud' },
  intl: { en: 'International', sw: 'Kimataifa', fr: 'International' },
};

export function localizedCountryName(country: CvCountry, locale: CvLocale): string {
  return COUNTRY_NAMES[country][locale];
}

export interface EmailJobMeta {
  label: string;
  description: string;
}

export const JOB_META: Record<EmailJob, Record<CvLocale, EmailJobMeta>> = {
  teacher: {
    en: {
      label: 'Teacher',
      description: 'Subject lines, body and attachment lists for school and TSC applications.',
    },
    sw: {
      label: 'Ualimu',
      description: 'Vichwa vya barua pepe, mwili wa barua na orodha ya nyaraka kwa maombi ya shule na TSC.',
    },
    fr: {
      label: 'Enseignant',
      description: 'Objets, corps de message et pièces à joindre pour les candidatures enseignantes.',
    },
  },
  government: {
    en: {
      label: 'Government & public service',
      description: 'Application emails that quote the advert reference exactly for public-service posts.',
    },
    sw: {
      label: 'Serikali na utumishi wa umma',
      description: 'Barua pepe za maombi zinazotaja kumbukumbu ya tangazo kwa nafasi za umma.',
    },
    fr: {
      label: 'Fonction publique',
      description: 'E-mails de candidature qui reprennent la référence de l’offre d’emploi public.',
    },
  },
  bank: {
    en: {
      label: 'Banking',
      description: 'Short, formal emails for branch, operations, credit and graduate roles.',
    },
    sw: {
      label: 'Benki',
      description: 'Barua pepe fupi na rasmi kwa nafasi za tawi, operations, mikopo na uhitimu.',
    },
    fr: {
      label: 'Banque',
      description: 'E-mails courts et formels pour les postes d’agence, d’exploitation et de crédit.',
    },
  },
  ngo: {
    en: {
      label: 'NGO & development',
      description: 'Field, programme and grants emails with reporting and safeguarding context.',
    },
    sw: {
      label: 'NGO na maendeleo',
      description: 'Barua pepe za miradi, programu na ruzuku zikiwamo ripoti na ulinzi wa walengwa.',
    },
    fr: {
      label: 'ONG et développement',
      description: 'E-mails pour postes de terrain, programmes et financements, avec redevabilité.',
    },
  },
  driver: {
    en: {
      label: 'Driver',
      description: 'Concise emails that lead with licence class, record and availability.',
    },
    sw: {
      label: 'Dereva',
      description: 'Barua pepe fupi zinazoanza na aina ya leseni, kumbukumbu na utaratibu wa kazi.',
    },
    fr: {
      label: 'Chauffeur',
      description: 'E-mails concis qui commencent par le permis, l’historique et la disponibilité.',
    },
  },
  'graduate-trainee': {
    en: {
      label: 'Graduate trainee',
      description: 'Structured-programme emails with deadlines, transcripts and motivation.',
    },
    sw: {
      label: 'Mafunzo ya kazi kwa wahitimu',
      description: 'Barua pepe za programu za mafunzo zikijumuisha muda, nakala za matokeo na motisha.',
    },
    fr: {
      label: 'Programme jeunes diplômés',
      description: 'E-mails pour programmes d’alternance, avec délais, relevés de notes et motivation.',
    },
  },
  internship: {
    en: {
      label: 'Internship & attachment',
      description: 'Student-friendly emails that state the attachment period and learning goals.',
    },
    sw: {
      label: 'Kujiunga na internship / attachment',
      description: 'Barua pepe kwa wanafunzi zikieleza muda wa kujifunza na malengo ya kujifunza.',
    },
    fr: {
      label: 'Stage',
      description: 'E-mails étudiants qui indiquent la durée du stage et les objectifs d’apprentissage.',
    },
  },
};

export function jobLabel(job: string, locale: CvLocale): string {
  if (isEmailJob(job)) return JOB_META[job][locale].label;
  return humaniseJob(job);
}

export function jobDescription(job: string, locale: CvLocale): string {
  if (isEmailJob(job)) return JOB_META[job][locale].description;
  return '';
}
