/**
 * Localized page copy for the interview Q&A and country landing pages.
 *
 * Kept in one pure module because these pages own their copy; the shared CV
 * chrome strings live in `@/lib/cv/locales`.
 */
import type { CvLocale } from '@/lib/cv/countries';

export interface InterviewUi {
  metaIndexTitle: string;
  metaIndexDescription: string;
  breadcrumbInterview: string;
  indexTitle: string;
  indexIntro: string;
  jobsHeading: string;
  jobsAvailable: string;
  empty: string;
  readQuestions: string;
  questionCount: string;
  job: {
    questionsHeading: string;
    faqHeading: string;
    tipsHeading: string;
    relatedHeading: string;
    templatesCta: string;
    letterCta: string;
    jobsCta: string;
    toolsCta: string;
    answerNote: string;
    otherJobs: string;
    showAnswersHint: string;
  };
  landing: {
    conventionsHeading: string;
    photo: string;
    dob: string;
    marital: string;
    referees: string;
    length: string;
    paper: string;
    dateFormat: string;
    portal: string;
    uploadLimit: string;
    expected: string;
    optional: string;
    discouraged: string;
    lengthValue: string;
    uploadValue: string;
    toolsHeading: string;
    templatesHeading: string;
    templatesEmpty: string;
    interviewHeading: string;
    interviewEmpty: string;
    jobsCta: string;
    toolsCta: string;
    guideTitleFallback: string;
    langNotice: string;
    viewIn: string;
  };
}

export const INTERVIEW_UI: Record<CvLocale, InterviewUi> = {
  en: {
    metaIndexTitle: 'Interview Questions & Answers for {country} Jobs',
    metaIndexDescription:
      'Interview questions and model answers for teaching, government, banking, NGO, driving and graduate jobs in {country}. Free preparation guides.',
    breadcrumbInterview: 'Interview questions',
    indexTitle: 'Interview questions and answers for {country}',
    indexIntro:
      'Prepare for job interviews in {country} with role-specific questions, model answers and local context. Each guide covers the questions panels actually ask, what a strong answer includes, common mistakes and practical tips for the recruitment process. Pick a job below to read every question and answer free, then use our CV templates and application letter tool to finish your application.',
    jobsHeading: 'Choose a job role',
    jobsAvailable: '{count} job guides available in {language}',
    empty: 'Interview guides for this country are being prepared. Meanwhile, you can browse jobs or use the CV tools.',
    readQuestions: 'Read questions & answers',
    questionCount: '{count} questions',
    job: {
      questionsHeading: 'Interview questions and model answers',
      faqHeading: 'Frequently asked questions',
      tipsHeading: 'Tips for your interview',
      relatedHeading: 'Other job guides for {country}',
      templatesCta: 'CV templates for {country}',
      letterCta: 'Write an application letter',
      jobsCta: 'Browse daily jobs',
      toolsCta: 'All free PDF tools',
      answerNote: 'Model answers are a guide, not a script. Adapt them to your real experience.',
      otherJobs: 'More interview guides',
      showAnswersHint: 'All questions and model answers are shown on this page.',
    },
    landing: {
      conventionsHeading: 'CV and application conventions for {country}',
      photo: 'Photo',
      dob: 'Date of birth',
      marital: 'Marital status',
      referees: 'Referees',
      length: 'CV length',
      paper: 'Paper size',
      dateFormat: 'Date format',
      portal: 'Application portal',
      uploadLimit: 'Upload limit',
      expected: 'Expected',
      optional: 'Optional',
      discouraged: 'Not recommended',
      lengthValue: '{min}–{max} pages',
      uploadValue: 'about {mb} MB per file',
      toolsHeading: 'Free CV tools for {country}',
      templatesHeading: 'CV templates for {country}',
      templatesEmpty: 'Templates for this country are on the way. Use the CV builder or check the other tools meanwhile.',
      interviewHeading: 'Interview questions by job',
      interviewEmpty: 'Interview guides are on the way. Browse daily jobs in the meantime.',
      jobsCta: 'Daily jobs',
      toolsCta: 'All free PDF tools',
      guideTitleFallback: 'CV and job application guide for {country}',
      langNotice: 'This guide is shown in {language}.',
      viewIn: 'Read in another language:',
    },
  },
  sw: {
    metaIndexTitle: 'Maswali na Majibu ya Mahojiano ya Kazi — {country}',
    metaIndexDescription:
      'Maswali ya mahojiano na majibu ya mfano kwa ualimu, serikali, benki, NGO, udereva na wahitimu nchini {country}. Miongozo ya bure.',
    breadcrumbInterview: 'Maswali ya mahojiano',
    indexTitle: 'Maswali na majibu ya mahojiano kwa {country}',
    indexIntro:
      'Jitayarishe kwa mahojiano ya kazi nchini {country} kwa maswali ya kazi husika, majibu ya mfano na muktadha wa nchini. Kila mwongozo unashughulikia maswali ambayo jopo huuliza, jibu zuri lina nini, makosa ya kawaida na vidokezo vya kiutendaji vya mchakato wa kuajiri. Chagua kazi hapa chini kusoma maswali na majibu yote bila malipo, kisha tumia violezo vya CV na kizazi cha barua ya maombi kukamilisha maombi yako.',
    jobsHeading: 'Chagua aina ya kazi',
    jobsAvailable: 'Miongozo {count} ya kazi inapatikana kwa {language}',
    empty: 'Miongozo ya mahojiano kwa nchi hii inaandaliwa. Wakati huo, unaweza kuangalia kazi au kutumia zana za CV.',
    readQuestions: 'Soma maswali na majibu',
    questionCount: 'Maswali {count}',
    job: {
      questionsHeading: 'Maswali ya mahojiano na majibu ya mfano',
      faqHeading: 'Maswali yanayoulizwa mara kwa mara',
      tipsHeading: 'Vidokezo kwa mahojiano yako',
      relatedHeading: 'Miongozo mingine ya kazi kwa {country}',
      templatesCta: 'Violezo vya CV kwa {country}',
      letterCta: 'Andika barua ya maombi',
      jobsCta: 'Angalia kazi za kila siku',
      toolsCta: 'Zana zote za PDF za bure',
      answerNote: 'Majibu ya mfano ni mwongozo, si maandishi ya kukariri. Yarekebishe kulingana na uzoefu wako halisi.',
      otherJobs: 'Miongozo mingine ya mahojiano',
      showAnswersHint: 'Maswali yote na majibu ya mfano yanaonyeshwa kwenye ukurasa huu.',
    },
    landing: {
      conventionsHeading: 'Mazoea ya CV na maombi kwa {country}',
      photo: 'Picha',
      dob: 'Tarehe ya kuzaliwa',
      marital: 'Hali ya ndoa',
      referees: 'Waelekezaji',
      length: 'Urefu wa CV',
      paper: 'Ukubwa wa karatasi',
      dateFormat: 'Muundo wa tarehe',
      portal: 'Jukwaa la maombi',
      uploadLimit: 'Kikomo cha kupakia',
      expected: 'Inatarajiwa',
      optional: 'Si lazima',
      discouraged: 'Haipendekezwi',
      lengthValue: 'Kurasa {min}–{max}',
      uploadValue: 'Takriban {mb} MB kwa faili',
      toolsHeading: 'Zana za bure za CV kwa {country}',
      templatesHeading: 'Violezo vya CV kwa {country}',
      templatesEmpty: 'Violezo vya nchi hii vinaandaliwa. Tumia kijenzi cha CV au angalia zana nyingine wakati huo.',
      interviewHeading: 'Maswali ya mahojiano kwa kazi',
      interviewEmpty: 'Miongozo ya mahojiano inaandaliwa. Kwa sasa angalia kazi za kila siku.',
      jobsCta: 'Kazi za kila siku',
      toolsCta: 'Zana zote za PDF za bure',
      guideTitleFallback: 'Mwongozo wa CV na maombi ya kazi kwa {country}',
      langNotice: 'Mwongozo huu unaonyeshwa kwa {language}.',
      viewIn: 'Soma kwa lugha nyingine:',
    },
  },
  fr: {
    metaIndexTitle: 'Questions et réponses d’entretien — emplois en {country}',
    metaIndexDescription:
      'Questions d’entretien et réponses modèles pour enseignant, fonction publique, banque, ONG, chauffeur et jeune diplômé en {country}. Guides gratuits.',
    breadcrumbInterview: 'Questions d’entretien',
    indexTitle: 'Questions et réponses d’entretien pour {country}',
    indexIntro:
      'Préparez vos entretiens d’embauche en {country} avec des questions propres au métier, des réponses modèles et le contexte local. Chaque guide couvre les questions réellement posées par les jurys, ce que contient une bonne réponse, les erreurs fréquentes et des conseils pratiques pour le recrutement. Choisissez un métier ci-dessous pour lire gratuitement toutes les questions et réponses, puis utilisez nos modèles de CV et le générateur de lettre pour finaliser votre candidature.',
    jobsHeading: 'Choisissez un métier',
    jobsAvailable: '{count} guides métiers disponibles en {language}',
    empty: 'Les guides d’entretien pour ce pays sont en préparation. En attendant, parcourez les offres ou utilisez les outils CV.',
    readQuestions: 'Lire les questions et réponses',
    questionCount: '{count} questions',
    job: {
      questionsHeading: 'Questions d’entretien et réponses modèles',
      faqHeading: 'Questions fréquentes',
      tipsHeading: 'Conseils pour votre entretien',
      relatedHeading: 'Autres guides métiers pour {country}',
      templatesCta: 'Modèles de CV pour {country}',
      letterCta: 'Rédiger une lettre de motivation',
      jobsCta: 'Voir les offres du jour',
      toolsCta: 'Tous les outils PDF gratuits',
      answerNote: 'Les réponses modèles sont un guide, pas un texte à réciter. Adaptez-les à votre expérience réelle.',
      otherJobs: 'Autres guides d’entretien',
      showAnswersHint: 'Toutes les questions et réponses modèles figurent sur cette page.',
    },
    landing: {
      conventionsHeading: 'Conventions CV et candidature pour {country}',
      photo: 'Photo',
      dob: 'Date de naissance',
      marital: 'Situation familiale',
      referees: 'Références',
      length: 'Longueur du CV',
      paper: 'Format papier',
      dateFormat: 'Format de date',
      portal: 'Plateforme de candidature',
      uploadLimit: 'Limite de dépôt',
      expected: 'Attendue',
      optional: 'Facultative',
      discouraged: 'Déconseillée',
      lengthValue: '{min}–{max} pages',
      uploadValue: 'environ {mb} Mo par fichier',
      toolsHeading: 'Outils CV gratuits pour {country}',
      templatesHeading: 'Modèles de CV pour {country}',
      templatesEmpty: 'Les modèles pour ce pays arrivent bientôt. Utilisez le générateur de CV ou les autres outils en attendant.',
      interviewHeading: 'Questions d’entretien par métier',
      interviewEmpty: 'Les guides d’entretien arrivent bientôt. Parcourez les offres du jour en attendant.',
      jobsCta: 'Offres d’emploi du jour',
      toolsCta: 'Tous les outils PDF gratuits',
      guideTitleFallback: 'Guide CV et candidature pour {country}',
      langNotice: 'Ce guide est affiché en {language}.',
      viewIn: 'Lire dans une autre langue :',
    },
  },
};

export function interviewUi(locale: CvLocale): InterviewUi {
  return INTERVIEW_UI[locale];
}

export function fillCopy(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in vars ? String(vars[key]) : match,
  );
}
