/**
 * Interview question catalogue metadata. Pure and client-safe.
 *
 * The six launch jobs are listed first in a stable order. Extra job slugs added
 * through the admin editor are still served; their label falls back to a
 * humanised slug.
 */
import type { CvCountry, CvLocale } from '@/lib/cv/countries';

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

export const INTERVIEW_JOBS = [
  'teacher',
  'government',
  'bank',
  'ngo',
  'driver',
  'graduate',
] as const;

export type InterviewJob = (typeof INTERVIEW_JOBS)[number];

export const JOB_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,40}$/;

export function isInterviewJob(value: unknown): value is InterviewJob {
  return typeof value === 'string' && (INTERVIEW_JOBS as readonly string[]).includes(value);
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

export const JOB_META: Record<InterviewJob, Record<CvLocale, { label: string; description: string }>> = {
  teacher: {
    en: {
      label: 'Teacher',
      description: 'Lesson planning, classroom management, assessment and TSC or ministry panel questions.',
    },
    sw: {
      label: 'Ualimu',
      description: 'Maandalizi ya somo, usimamizi wa darasa, tathmini na maswali ya TSC au wizara ya elimu.',
    },
    fr: {
      label: 'Enseignant',
      description: 'Préparation des cours, gestion de classe, évaluation et questions du jury ou ministère.',
    },
  },
  government: {
    en: {
      label: 'Government & public service',
      description: 'Integrity, service delivery, records, policy and public-service panel questions.',
    },
    sw: {
      label: 'Serikali na utumishi wa umma',
      description: 'Uadilifu, utoaji wa huduma, kumbukumbu, sera na maswali ya jopo la utumishi wa umma.',
    },
    fr: {
      label: 'Fonction publique',
      description: 'Intégrité, service aux usagers, dossiers, politiques publiques et questions du jury.',
    },
  },
  bank: {
    en: {
      label: 'Banking',
      description: 'Customer service, KYC, cash handling, loans and compliance questions.',
    },
    sw: {
      label: 'Benki',
      description: 'Huduma kwa wateja, KYC, kushughulikia fedha, mikopo na maswali ya utii wa kanuni.',
    },
    fr: {
      label: 'Banque',
      description: 'Service client, KYC, manipulation des espèces, crédits et conformité.',
    },
  },
  ngo: {
    en: {
      label: 'NGO & development',
      description: 'Community projects, accountability, budgets, safeguarding and donor reporting.',
    },
    sw: {
      label: 'NGO na maendeleo',
      description: 'Miradi ya jamii, uwajibikaji, bajeti, ulinzi wa walengwa na ripoti za wafadhili.',
    },
    fr: {
      label: 'ONG et développement',
      description: 'Projets communautaires, redevabilité, budgets, sauvegarde et rapports bailleurs.',
    },
  },
  driver: {
    en: {
      label: 'Driver',
      description: 'Licences, vehicle checks, road safety, trip records and professional conduct.',
    },
    sw: {
      label: 'Dereva',
      description: 'Leseni, ukaguzi wa gari, usalama barabarani, kumbukumbu za safari na maadili kazini.',
    },
    fr: {
      label: 'Chauffeur',
      description: 'Permis, contrôles du véhicule, sécurité routière, carnets de bord et conduite professionnelle.',
    },
  },
  graduate: {
    en: {
      label: 'Graduate trainee',
      description: 'Teamwork, learning agility, problem-solving and career motivation for new graduates.',
    },
    sw: {
      label: 'Mhitimu / mafunzo ya kazi',
      description: 'Kazi ya timu, kujifunza haraka, utatuzi wa matatizo na malengo ya kazi kwa wahitimu wapya.',
    },
    fr: {
      label: 'Jeune diplômé',
      description: 'Travail d’équipe, apprentissage rapide, résolution de problèmes et motivation professionnelle.',
    },
  },
};

export function jobLabel(job: string, locale: CvLocale): string {
  if (isInterviewJob(job)) return JOB_META[job][locale].label;
  return humaniseJob(job);
}

export function jobDescription(job: string, locale: CvLocale): string {
  if (isInterviewJob(job)) return JOB_META[job][locale].description;
  return '';
}
