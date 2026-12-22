/**
 * Editor and page chrome for /cv/[country]/letters/[type].
 *
 * Letter-specific prose lives in the JSON content files; this file only holds
 * the small, reusable UI strings (headings, field labels, buttons) for the
 * three launch locales, mirroring how `@/lib/cv/locales` handles CV chrome.
 */
import type { CvLocale } from '@/lib/cv/countries';

export interface FormalEditorUi {
  badge: string;
  headings: {
    guide: string;
    howTo: string;
    sample: string;
    tips: string;
    faq: string;
    editor: string;
    fields: string;
    preview: string;
    related: string;
  };
  /** Field labels keyed by `{{token}}` name. Unknown keys fall back to `fieldFallback`. */
  fieldLabels: Record<string, string>;
  fieldFallback: string;
  help: {
    editNote: string;
    staleNote: string;
    regenerate: string;
    keepEdits: string;
    reset: string;
    fieldsHint: string;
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
    pdfNote: string;
  };
  links: {
    lettersIndex: string;
    hub: string;
    applicationLetter: string;
    referenceLetter: string;
    organizer: string;
    emails: string;
    checklists: string;
    jobs: string;
  };
  labels: {
    language: string;
    relatedHeading: string;
    otherLetters: string;
    availableIn: string;
  };
  /** Letters index page copy; `{country}` is replaced with the country name. */
  index: {
    title: string;
    description: string;
    metaDescription: string;
    heading: string;
    empty: string;
  };
}

const EN: FormalEditorUi = {
  badge: 'Formal letter',
  headings: {
    guide: 'Guide',
    howTo: 'How to write this letter',
    sample: 'Sample letter',
    tips: 'Tips for this letter',
    faq: 'Frequently asked questions',
    editor: 'Letter editor',
    fields: 'Your details',
    preview: 'Your letter (edit here)',
    related: 'Related CV tools',
  },
  fieldLabels: {
    senderName: 'Your full name',
    senderAddress: 'Your address',
    senderContact: 'Phone and email',
    organization: 'Your school, employer or institution',
    date: 'Date of the letter',
    recipientName: 'Recipient (name or title)',
    recipientTitle: 'Recipient position',
    recipientAddress: 'Recipient address',
    greetingName: 'Name used in the greeting (optional)',
    lastWorkingDay: 'Last working day',
    noticePeriod: 'Notice period',
    reason: 'Reason',
    leaveType: 'Type of leave',
    startDate: 'Start date',
    endDate: 'End date',
    introducedName: 'Person being introduced',
    introducedRole: 'Their role',
    purpose: 'Purpose',
    validity: 'Validity period',
    issue: 'What went wrong',
    referenceNo: 'Reference number (optional)',
    desiredAction: 'Action you are asking for',
    candidateName: 'Candidate name',
    relationship: 'Your relationship to the candidate',
    period: 'Period you worked together',
    achievement: 'Main achievement',
    incident: 'What happened',
    incidentDate: 'Date of the incident',
    remedy: 'How you will fix it',
    studentName: 'Student name',
    className: 'Class or form',
    schoolName: 'School name',
    currentSchool: 'Current school',
    targetSchool: 'School you are applying to',
    term: 'Term or year',
    amountDue: 'Amount due',
    paymentPlan: 'Proposed payment plan',
    destination: 'Destination',
    travelDates: 'Travel dates',
    chaperone: 'Adult accompanying the student',
  },
  fieldFallback: 'Value',
  help: {
    editNote: 'You can type directly in the letter. Changing a field regenerates the template unless you have edited the text.',
    staleNote: 'You edited the letter, so new field values are not applied automatically.',
    regenerate: 'Regenerate from template',
    keepEdits: 'Keep my edits',
    reset: 'Reset',
    fieldsHint: 'Every field below is filled into the sample letter for you.',
  },
  buttons: {
    copy: 'Copy text',
    print: 'Print',
    pdf: 'Download PDF (free)',
    docx: 'Download DOCX',
    copied: 'Copied!',
    pdfBusy: 'Building PDF…',
    docxBusy: 'Building DOCX…',
    failed: 'Sorry, something went wrong. Please try again.',
  },
  premium: {
    badge: 'Premium',
    upgradeTitle: 'DOCX export is a Premium feature',
    upgradeBody: 'PDF export is free for everyone and includes a small ZevPdf mark. Premium members can download the letter as an editable Word document and remove the mark.',
    upgradeCta: 'Upgrade',
    pdfNote: 'Free PDF exports carry a faint ZevPdf mark; Premium removes it.',
  },
  links: {
    lettersIndex: 'All formal letter templates',
    hub: 'CV tools',
    applicationLetter: 'Job application letter generator',
    referenceLetter: 'Reference letter generator',
    organizer: 'Document organizer',
    emails: 'Job application email templates',
    checklists: 'Portal document checklists',
    jobs: 'Jobs and careers',
  },
  labels: {
    language: 'Language',
    relatedHeading: 'Continue your application',
    otherLetters: 'More formal letters',
    availableIn: 'Available in',
  },
  index: {
    title: 'Formal Letter Templates for {country}',
    description:
      'Free formal letter templates for {country}: resignation, leave, introduction, complaint, reference, apology, school leave, transfer, fee extension and travel permission — each with a guide, a sample and a PDF editor.',
    metaDescription:
      'Free formal letter templates for {country}: resignation, leave, complaint, school and fee letters with a guide, sample and PDF editor.',
    heading: 'Choose a letter type',
    empty: 'No letter templates are published for this country yet.',
  },
};

const SW: FormalEditorUi = {
  badge: 'Barua rasmi',
  headings: {
    guide: 'Mwongozo',
    howTo: 'Jinsi ya kuandika barua hii',
    sample: 'Mfano wa barua',
    tips: 'Vidokezo kwa barua hii',
    faq: 'Maswali yanayoulizwa mara kwa mara',
    editor: 'Kihariri cha barua',
    fields: 'Taarifa zako',
    preview: 'Barua yako (hariri hapa)',
    related: 'Zana zingine za CV',
  },
  fieldLabels: {
    senderName: 'Jina lako kamili',
    senderAddress: 'Anwani yako',
    senderContact: 'Simu na barua pepe',
    organization: 'Shule, kazi au taasisi yako',
    date: 'Tarehe ya barua',
    recipientName: 'Mpokeaji (jina au cheo)',
    recipientTitle: 'Cheo cha mpokeaji',
    recipientAddress: 'Anwani ya mpokeaji',
    greetingName: 'Jina katika salamu (hiari)',
    lastWorkingDay: 'Siku ya mwisho ya kazi',
    noticePeriod: 'Kipindi cha taarifa (notice)',
    reason: 'Sababu',
    leaveType: 'Aina ya likizo',
    startDate: 'Tarehe ya kuanza',
    endDate: 'Tarehe ya kumalizia',
    introducedName: 'Mtu anayetambulishwa',
    introducedRole: 'Nafasi yake',
    purpose: 'Lengo',
    validity: 'Kipindi cha uhalali',
    issue: 'Kinachojitokeza',
    referenceNo: 'Namba ya kumbukumbu (hiari)',
    desiredAction: 'Hatua unaomba ichukuliwe',
    candidateName: 'Jina la mwombaji',
    relationship: 'Uhusiano wako na mwombaji',
    period: 'Kipindi mlikofanya kazi pamoja',
    achievement: 'Mafanikio makuu',
    incident: 'Kilichotokea',
    incidentDate: 'Tarehe ya tukio',
    remedy: 'Jinsi utakavyorekebisha',
    studentName: 'Jina la mwanafunzi',
    className: 'Darasa',
    schoolName: 'Jina la shule',
    currentSchool: 'Shule ya sasa',
    targetSchool: 'Unayokuwa nenda',
    term: 'Muhula au mwaka',
    amountDue: 'Kiasi kinachodaiwa',
    paymentPlan: 'Mpango wa malipo unaopendekezwa',
    destination: 'Kuelekea',
    travelDates: 'Tarehe za safari',
    chaperone: 'Mtu mzima anayeongoza mwanafunzi',
  },
  fieldFallback: 'Thamani',
  help: {
    editNote: 'Unaweza kuandika moja kwa moja ndani ya barua. Kubadilisha sehemu ya fomu hujenga upya kiolezo isipokuwa umeihariri maandishi.',
    staleNote: 'Umehariri barua, kwa hivyo thamani mpya za fomu hazitumiki kiotomatiki.',
    regenerate: 'Tengeneza upya kutoka kiolezo',
    keepEdits: 'Weka mabadiliko yangu',
    reset: 'Anzisha upya',
    fieldsHint: 'Kila sehemu hapa chini hujazwa ndani ya kiolezo cha barua.',
  },
  buttons: {
    copy: 'Nakili maandishi',
    print: 'Chapisha',
    pdf: 'Pakua PDF (bure)',
    docx: 'Pakua DOCX',
    copied: 'Imenakiliwa!',
    pdfBusy: 'Inatengeneza PDF...',
    docxBusy: 'Inatengeneza DOCX...',
    failed: 'Samahani, hitilafu imetokea. Tafadhali jaribu tena.',
  },
  premium: {
    badge: 'Premium',
    upgradeTitle: 'Upakuaji wa DOCX ni kipengele cha Premium',
    upgradeBody: 'PDF ni bure kwa wote na ina alama ndogo ya ZevPdf. Wanachama Premium wanaweza kupakua barua kama hati inayohaririwa ya Word na kuondoa alama hiyo.',
    upgradeCta: 'Fungua Premium',
    pdfNote: 'PDF za bure zina alama hafifu ya ZevPdf; Premium huiondoa.',
  },
  links: {
    lettersIndex: 'Violezo vyote vya barua rasmi',
    hub: 'Zana za CV',
    applicationLetter: 'Kizalishaji cha barua ya maombi ya kazi',
    referenceLetter: 'Kizalishaji cha barua ya uthibitisho',
    organizer: 'Mpangili wa nyaraka',
    emails: 'Violezo vya barua pepe za maombi',
    checklists: 'Orodha za nyaraka za portali',
    jobs: 'Ajira na taaluma',
  },
  labels: {
    language: 'Lugha',
    relatedHeading: 'Endelea na maombi yako',
    otherLetters: 'Barua rasmi nyingine',
    availableIn: 'Inapatikana kwa',
  },
  index: {
    title: 'Violezo vya Barua Rasmi kwa {country}',
    description:
      'Violezo vya barua rasmi bure kwa {country}: barua ya kujiuzulu, ombi la likizo, utambulisho, malalamiko, uthibitisho, msamaha, likizo ya shule, kuhamia shule, kuongeza muda wa kulipa ada na ruhusa ya safari — kila kimoja kina mwongozo, mfano na kihariri cha PDF.',
    heading: 'Chagua aina ya barua',
    metaDescription:
      'Violezo vya barua rasmi bure kwa {country}: barua ya kujiuzulu, likizo, utambulisho, malalamiko na barua za shule — kila kimoja kina mwongozo, mfano na kihariri cha PDF.',
    empty: 'Hakuna violezo vya barua vilivyochapishwa kwa nchi hii bado.',
  },
};

const FR: FormalEditorUi = {
  badge: 'Lettre formelle',
  headings: {
    guide: 'Guide',
    howTo: 'Comment rédiger cette lettre',
    sample: 'Lettre exemple',
    tips: 'Conseils pour cette lettre',
    faq: 'Questions fréquentes',
    editor: 'Éditeur de lettre',
    fields: 'Vos informations',
    preview: 'Votre lettre (modifiable)',
    related: 'Outils CV associés',
  },
  fieldLabels: {
    senderName: 'Votre nom complet',
    senderAddress: 'Votre adresse',
    senderContact: 'Téléphone et e-mail',
    organization: 'Votre école, employeur ou institution',
    date: 'Date de la lettre',
    recipientName: 'Destinataire (nom ou fonction)',
    recipientTitle: 'Fonction du destinataire',
    recipientAddress: 'Adresse du destinataire',
    greetingName: 'Nom utilisé dans la formule d’appel (facultatif)',
    lastWorkingDay: 'Dernier jour de travail',
    noticePeriod: 'Préavis',
    reason: 'Motif',
    leaveType: 'Type de congé',
    startDate: 'Date de début',
    endDate: 'Date de fin',
    introducedName: 'Personne présentée',
    introducedRole: 'Son rôle',
    purpose: 'Objectif',
    validity: 'Période de validité',
    issue: 'Ce qui s’est passé',
    referenceNo: 'Référence (facultatif)',
    desiredAction: 'Action demandée',
    candidateName: 'Nom du candidat',
    relationship: 'Votre relation avec le candidat',
    period: 'Période de collaboration',
    achievement: 'Réalisation principale',
    incident: 'L’incident',
    incidentDate: 'Date de l’incident',
    remedy: 'Correction prévue',
    studentName: 'Nom de l’élève',
    className: 'Classe',
    schoolName: 'Nom de l’école',
    currentSchool: 'École actuelle',
    targetSchool: 'École visée',
    term: 'Trimestre ou année',
    amountDue: 'Montant dû',
    paymentPlan: 'Plan de paiement proposé',
    destination: 'Destination',
    travelDates: 'Dates du voyage',
    chaperone: 'Adulte accompagnateur',
  },
  fieldFallback: 'Valeur',
  help: {
    editNote: 'Vous pouvez saisir directement dans la lettre. Modifier un champ régénère le modèle sauf si vous avez édité le texte.',
    staleNote: 'Vous avez modifié la lettre : les nouvelles valeurs des champs ne sont pas appliquées automatiquement.',
    regenerate: 'Régénérer à partir du modèle',
    keepEdits: 'Garder mes modifications',
    reset: 'Réinitialiser',
    fieldsHint: 'Chaque champ ci-dessous est injecté dans la lettre exemple.',
  },
  buttons: {
    copy: 'Copier le texte',
    print: 'Imprimer',
    pdf: 'Télécharger le PDF (gratuit)',
    docx: 'Télécharger le DOCX',
    copied: 'Copié !',
    pdfBusy: 'Création du PDF…',
    docxBusy: 'Création du DOCX…',
    failed: 'Désolé, une erreur est survenue. Veuillez réessayer.',
  },
  premium: {
    badge: 'Premium',
    upgradeTitle: 'L’export DOCX est réservé aux membres Premium',
    upgradeBody: 'L’export PDF est gratuit pour tout le monde et comporte une petite marque ZevPdf. Les membres Premium téléchargent la lettre en Word modifiable et suppriment cette marque.',
    upgradeCta: 'Passer Premium',
    pdfNote: 'Les PDF gratuits portent une marque discrète ZevPdf ; Premium la supprime.',
  },
  links: {
    lettersIndex: 'Tous les modèles de lettres formelles',
    hub: 'Outils CV',
    applicationLetter: 'Générateur de lettre de candidature',
    referenceLetter: 'Générateur de lettre de recommandation',
    organizer: 'Organiseur de documents',
    emails: 'Modèles d’e-mail de candidature',
    checklists: 'Check-lists de documents par portail',
    jobs: 'Emplois et carrière',
  },
  labels: {
    language: 'Langue',
    relatedHeading: 'Poursuivez votre candidature',
    otherLetters: 'Autres lettres formelles',
    availableIn: 'Disponible en',
  },
  index: {
    title: 'Modèles de lettres formelles pour {country}',
    description:
      'Modèles de lettres formelles gratuits pour {country} : démission, congé, introduction, réclamation, recommandation, excuses, congé scolaire, transfert, échelonnement des frais et autorisation de voyage — chacun avec un guide, un modèle et un éditeur PDF.',
    heading: 'Choisissez un type de lettre',
    metaDescription:
      'Modèles de lettres formelles gratuits pour {country} : démission, congé, réclamation, lettres scolaires et frais — chacun avec guide, modèle et éditeur PDF.',
    empty: 'Aucun modèle n’est encore publié pour ce pays.',
  },
};

const UI: Record<CvLocale, FormalEditorUi> = { en: EN, sw: SW, fr: FR };

export function formalUi(locale: CvLocale): FormalEditorUi {
  return UI[locale] ?? EN;
}

const COUNTRY_NAMES: Record<CvLocale, Record<string, string>> = {
  en: {
    tz: 'Tanzania',
    ke: 'Kenya',
    ug: 'Uganda',
    rw: 'Rwanda',
    ng: 'Nigeria',
    za: 'South Africa',
    intl: 'International',
  },
  sw: {
    tz: 'Tanzania',
    ke: 'Kenya',
    ug: 'Uganda',
    rw: 'Rwanda',
    ng: 'Nigeria',
    za: 'Afrika Kusini',
    intl: 'Kimataifa',
  },
  fr: {
    tz: 'Tanzanie',
    ke: 'Kenya',
    ug: 'Ouganda',
    rw: 'Rwanda',
    ng: 'Nigeria',
    za: 'Afrique du Sud',
    intl: 'International',
  },
};

/** Country name in the active locale (falls back to the English name). */
export function localizedCountryName(country: string, locale: CvLocale): string {
  return COUNTRY_NAMES[locale]?.[country] ?? COUNTRY_NAMES.en[country] ?? country.toUpperCase();
}

/** Replaces `{country}` (and any `{key}`) placeholder in an index string. */
export function fillIndexCopy(template: string, vars: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}

/** Localised label for a `{{token}}` field, falling back to a readable key. */
export function fieldLabel(ui: FormalEditorUi, key: string): string {
  return ui.fieldLabels[key] ?? key.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase());
}
