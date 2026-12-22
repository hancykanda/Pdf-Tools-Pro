/**
 * Fill-in field registry for the email composer. Pure and client-safe.
 *
 * A field only exists when the JSON `bodyTemplate` (or the follow-up email)
 * contains its `{{key}}` placeholder, so a guide never shows an input the
 * template does not use. Samples are neutral examples — they never assert a
 * fact about a specific employer or portal limit.
 */
import type { CvCountry, CvLocale } from '@/lib/cv/countries';

/** Example phone number per country (obviously illustrative, not a real subscriber). */
const PHONE_SAMPLE: Record<CvCountry, string> = {
  tz: '+255 712 345 678',
  ke: '+254 712 345 678',
  ug: '+256 712 345 678',
  rw: '+250 781 234 567',
  ng: '+234 802 345 6789',
  za: '+27 82 345 6789',
  intl: '+255 712 345 678',
};

export interface EmailFieldSpec {
  /** Placeholder key without the braces, e.g. `position`. */
  key: string;
  label: string;
  /** Neutral example shown as the input value until the applicant edits it. */
  sample: string;
  /** Render a multi-line input for longer answers. */
  multiline?: boolean;
}

export interface EmailFieldContext {
  /** Localized job label, used as the sample for `position`. */
  jobLabel: string;
  /** Application portal or job-board name from the country config, used for `source`. */
  portalName: string;
}

const LABELS: Record<
  CvLocale,
  Record<
    string,
    { label: string; sample: string; multiline?: boolean }
  >
> = {
  en: {
    greeting: { label: 'Greeting', sample: 'Dear Hiring Manager,' },
    position: { label: 'Job title exactly as advertised', sample: '' },
    company: { label: 'Hiring organisation', sample: 'The employer named in the advert' },
    source: { label: 'Where you saw the advert', sample: '' },
    refNumber: { label: 'Advert reference number', sample: '001/2026/10 — copy it exactly' },
    registration: {
      label: 'Professional registration number (if asked for)',
      sample: 'Your licence, TSC or council number',
    },
    qualification: {
      label: 'Your key qualification',
      sample: 'Bachelor of Education (Secondary), Upper Second',
    },
    experience: {
      label: 'Your experience',
      sample: 'four years teaching the subject to secondary learners',
      multiline: true,
    },
    achievement: {
      label: 'One measurable achievement',
      sample: 'raised my class pass rate from 62% to 81% in one academic year',
      multiline: true,
    },
    closing: {
      label: 'Closing sentence',
      sample: 'I can start on the date you need and I am reachable on the numbers below.',
      multiline: true,
    },
    fullName: { label: 'Your full name', sample: 'Amina Juma' },
    phone: { label: 'Phone number', sample: '' },
    email: { label: 'Email address', sample: 'yourname@example.com' },
  },
  sw: {
    greeting: { label: 'Salamu', sample: 'Habari Bwana/Heshimiwa Meneja wa Kuajiri,' },
    position: { label: 'Kichwa cha nafasi kama kilivyotangazwa', sample: '' },
    company: { label: 'Taasisi inayoajiri', sample: 'Taasisi iliyotajwa kwenye tangazo' },
    source: { label: 'Umeona tangazo kwenye', sample: '' },
    refNumber: { label: 'Namba ya kumbukumbu ya tangazo', sample: '001/2026/10 — ipe nakili kamili' },
    registration: {
      label: 'Namba ya usajili wa kitaalamu (ikihitajika)',
      sample: 'Namba yako ya leseni, TSC au chama cha kitaalamu',
    },
    qualification: {
      label: 'Tahadhari yako kuu ya kitaaluma',
      sample: 'Shahada ya Kuelimu (Sekondari), Daraja la Pili la Hali ya Juu',
    },
    experience: {
      label: 'Uzoefu wako',
      sample: 'miaka minne ya kufundisha somo hili kwa wanafunzi wa sekondari',
      multiline: true,
    },
    achievement: {
      label: 'Mafanikio mmoja yanayopimika',
      sample: 'kuongeza kiwango cha mafanikyo kutoka 62% hadi 81% katika mwaka mmoja wa masomo',
      multiline: true,
    },
    closing: {
      label: 'Sentensi ya kufunga',
      sample: 'Naweza kuanza kazi kwa tarehe unayohitaji na nipo kwenye simu zilizo hapa chini.',
      multiline: true,
    },
    fullName: { label: 'Jina lako kamili', sample: 'Amina Juma' },
    phone: { label: 'Namba ya simu', sample: '' },
    email: { label: 'Anwani ya barua pepe', sample: 'jinalako@mfano.com' },
  },
  fr: {
    greeting: { label: 'Formule d’appel', sample: 'Madame, Monsieur,' },
    position: { label: 'Intitulé du poste tel qu’annoncé', sample: '' },
    company: { label: 'Organisation qui recrute', sample: 'L’employeur cité dans l’annonce' },
    source: { label: 'Où vous avez vu l’annonce', sample: '' },
    refNumber: { label: 'Référence de l’annonce', sample: '001/2026/10 — recopiez-la exactement' },
    registration: {
      label: 'Numéro d’inscription professionnelle (si demandé)',
      sample: 'Votre numéro de permis, TSC ou ordre professionnel',
    },
    qualification: {
      label: 'Votre diplôme principal',
      sample: 'Licence en enseignement, mention assez bien',
    },
    experience: {
      label: 'Votre expérience',
      sample: 'quatre ans d’enseignement de la matière au secondaire',
      multiline: true,
    },
    achievement: {
      label: 'Une réalisation mesurable',
      sample: 'faire passer le taux de réussite de ma classe de 62 % à 81 % en une année',
      multiline: true,
    },
    closing: {
      label: 'Phrase de conclusion',
      sample: 'Je peux démarrer à la date requise et je suis joignable aux coordonnées ci-dessous.',
      multiline: true,
    },
    fullName: { label: 'Votre nom complet', sample: 'Amina Juma' },
    phone: { label: 'Numéro de téléphone', sample: '' },
    email: { label: 'Adresse e-mail', sample: 'votrenom@exemple.com' },
  },
};

/**
 * Ordered field specs for one guide. `phone` is seeded with a country example
 * so the sample reads like a real East/Southern African number.
 */
export function emailFieldSpecs(
  locale: CvLocale,
  country: CvCountry,
  ctx: EmailFieldContext,
): EmailFieldSpec[] {
  const labels = LABELS[locale];
  const order = [
    'greeting',
    'position',
    'company',
    'source',
    'refNumber',
    'registration',
    'qualification',
    'experience',
    'achievement',
    'closing',
    'fullName',
    'phone',
    'email',
  ];
  const specs: EmailFieldSpec[] = [];
  for (const key of order) {
    const entry = labels[key];
    if (!entry) continue;
    const sample =
      key === 'position'
        ? ctx.jobLabel
        : key === 'source'
          ? ctx.portalName
          : key === 'phone'
            ? PHONE_SAMPLE[country]
            : entry.sample;
    specs.push({ key, label: entry.label, sample, ...(entry.multiline ? { multiline: true } : {}) });
  }
  return specs;
}
