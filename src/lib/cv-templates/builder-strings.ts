/**
 * Localized UI strings for the CV builder form. Kept as data (not hardcoded
 * component prose) so new locales can be added by extending this table.
 */
import type { CvLocale } from './types';

export interface BuilderStrings {
  title: string;
  subtitle: string;
  tabPersonal: string;
  tabSummary: string;
  tabExperience: string;
  tabEducation: string;
  tabSkills: string;
  tabReferees: string;
  tabDesign: string;
  fullName: string;
  jobTitle: string;
  email: string;
  phone: string;
  address: string;
  website: string;
  linkedin: string;
  registrationNumber: string;
  registrationHint: string;
  dateOfBirth: string;
  maritalStatus: string;
  nationality: string;
  photo: string;
  photoHint: string;
  uploadPhoto: string;
  removePhoto: string;
  summaryLabel: string;
  summaryHint: string;
  addExperience: string;
  remove: string;
  role: string;
  employer: string;
  location: string;
  start: string;
  end: string;
  endHint: string;
  bullets: string;
  addBullet: string;
  addEducation: string;
  qualification: string;
  institution: string;
  details: string;
  skillsLabel: string;
  skillsHint: string;
  addSkill: string;
  languages: string;
  languageName: string;
  languageLevel: string;
  addLanguage: string;
  certifications: string;
  addCertification: string;
  certName: string;
  issuer: string;
  year: string;
  addReferee: string;
  refereeName: string;
  refereeTitle: string;
  organization: string;
  refereePhone: string;
  refereeEmail: string;
  template: string;
  color: string;
  font: string;
  paper: string;
  a4: string;
  letter: string;
  downloadPdf: string;
  downloadDocx: string;
  working: string;
  premiumNotice: string;
  upgrade: string;
  premiumTemplate: string;
  preview: string;
  errorEmptyName: string;
  errorGeneric: string;
  optional: string;
  fontSans: string;
  fontSerif: string;
  fontModern: string;
  fontClassic: string;
  howToName: string;
  howToDescription: string;
  step1Name: string;
  step1Text: string;
  step2Name: string;
  step2Text: string;
  step3Name: string;
  step3Text: string;
  step4Name: string;
  step4Text: string;
}

const en: BuilderStrings = {
  title: 'CV Builder',
  subtitle: 'Fill in your details, pick a template and download a clean PDF. Nothing you type is stored on our servers.',
  tabPersonal: 'Personal',
  tabSummary: 'Summary',
  tabExperience: 'Experience',
  tabEducation: 'Education',
  tabSkills: 'Skills',
  tabReferees: 'Referees',
  tabDesign: 'Design',
  fullName: 'Full name',
  jobTitle: 'Job title',
  email: 'Email',
  phone: 'Phone',
  address: 'Address / location',
  website: 'Website (optional)',
  linkedin: 'LinkedIn (optional)',
  registrationNumber: 'Registration / licence number',
  registrationHint: 'e.g. TSC number, nursing council number, driving licence class',
  dateOfBirth: 'Date of birth',
  maritalStatus: 'Marital status',
  nationality: 'Nationality',
  photo: 'Photo (optional)',
  photoHint: 'Passport-style photo, kept in your browser only. Recommended for public-sector applications.',
  uploadPhoto: 'Upload photo',
  removePhoto: 'Remove photo',
  summaryLabel: 'Professional summary',
  summaryHint: '3–4 sentences: who you are, years of experience, and your strongest results.',
  addExperience: 'Add experience',
  remove: 'Remove',
  role: 'Role / position',
  employer: 'Employer',
  location: 'Location',
  start: 'Start (MM/YYYY)',
  end: 'End (MM/YYYY)',
  endHint: 'Leave empty if this is your current job.',
  bullets: 'Achievements / duties',
  addBullet: 'Add line',
  addEducation: 'Add education',
  qualification: 'Qualification',
  institution: 'Institution',
  details: 'Details (grade, honours…)',
  skillsLabel: 'Skills',
  skillsHint: 'One skill per line. Use the exact words from the job advert where honest.',
  addSkill: 'Add skill',
  languages: 'Languages',
  languageName: 'Language',
  languageLevel: 'Level',
  addLanguage: 'Add language',
  certifications: 'Certifications & licences',
  addCertification: 'Add certification',
  certName: 'Name',
  issuer: 'Issuing body',
  year: 'Year',
  addReferee: 'Add referee',
  refereeName: 'Name',
  refereeTitle: 'Title / position',
  organization: 'Organization',
  refereePhone: 'Phone',
  refereeEmail: 'Email',
  template: 'Template',
  color: 'Accent colour',
  font: 'Font',
  paper: 'Paper size',
  a4: 'A4',
  letter: 'US Letter',
  downloadPdf: 'Download PDF',
  downloadDocx: 'Download DOCX (Premium)',
  working: 'Preparing your file…',
  premiumNotice: 'DOCX export is a premium feature. Upgrade to download editable Word files and remove the free-tier footer.',
  upgrade: 'Upgrade',
  premiumTemplate: 'Premium template — upgrade to use it.',
  preview: 'Live preview',
  errorEmptyName: 'Please enter your full name before downloading.',
  errorGeneric: 'Something went wrong. Please try again.',
  optional: 'optional',
  fontSans: 'Sans (Arial)',
  fontSerif: 'Serif (Georgia)',
  fontModern: 'Modern (Trebuchet)',
  fontClassic: 'Classic (Tahoma)',
  howToName: 'How to build a CV with the ZevPdf CV builder',
  howToDescription: 'Create a country-appropriate CV in four steps and download it as PDF.',
  step1Name: 'Enter your details',
  step1Text: 'Fill the personal, summary, experience, education, skills and referees tabs. Add a photo only if the application expects one.',
  step2Name: 'Choose a template and style',
  step2Text: 'Pick a template in the Design tab, then set the accent colour, font and paper size (A4 or Letter).',
  step3Name: 'Check the live preview',
  step3Text: 'Read the preview on the right. Keep the CV to one or two pages and check dates and contact details.',
  step4Name: 'Download',
  step4Text: 'Click Download PDF for a free, print-ready file. Premium users can also download an editable DOCX.',
};

const sw: BuilderStrings = {
  title: 'Mtengenezaji wa CV',
  subtitle: 'Jaza taarifa zako, chagua kiolezo na pakua PDF safi. Taarifa unazoandika hazihifadhiwi kwenye seva zetu.',
  tabPersonal: 'Binafsi',
  tabSummary: 'Muhtasari',
  tabExperience: 'Uzoefu',
  tabEducation: 'Elimu',
  tabSkills: 'Ujuzi',
  tabReferees: 'Wadhamini',
  tabDesign: 'Muundo',
  fullName: 'Jina kamili',
  jobTitle: 'Cheo cha kazi',
  email: 'Barua pepe',
  phone: 'Simu',
  address: 'Anwani / mahali',
  website: 'Tovuti (hiari)',
  linkedin: 'LinkedIn (hiari)',
  registrationNumber: 'Namba ya usajili / leseni',
  registrationHint: 'mf. namba ya TSC, namba ya baraza la uuguzi, daraja la leseni ya udereva',
  dateOfBirth: 'Tarehe ya kuzaliwa',
  maritalStatus: 'Hali ya ndoa',
  nationality: 'Utaifa',
  photo: 'Picha (hiari)',
  photoHint: 'Picha ya aina ya pasipoti, hubaki kwenye kivinjari chako pekee. Inapendekezwa kwa maombi ya sekta ya umma.',
  uploadPhoto: 'Pakia picha',
  removePhoto: 'Ondoa picha',
  summaryLabel: 'Muhtasari wa kitaaluma',
  summaryHint: 'Sentensi 3–4: wewe ni nani, uzoefu wa miaka mingapi, na matokeo yako bora.',
  addExperience: 'Ongeza uzoefu',
  remove: 'Ondoa',
  role: 'Cheo / nafasi',
  employer: 'Mwajiri',
  location: 'Mahali',
  start: 'Kuanza (MM/YYYY)',
  end: 'Kumaliza (MM/YYYY)',
  endHint: 'Acha wazi kama hii ni kazi yako ya sasa.',
  bullets: 'Mafanikio / majukumu',
  addBullet: 'Ongeza mstari',
  addEducation: 'Ongeza elimu',
  qualification: 'Sifa / cheti',
  institution: 'Taasisi',
  details: 'Maelezo (daraja, heshima…)',
  skillsLabel: 'Ujuzi',
  skillsHint: 'Ujuzi mmoja kwa mstari. Tumia maneno ya tangazo la kazi pale yalipo ya kweli.',
  addSkill: 'Ongeza ujuzi',
  languages: 'Lugha',
  languageName: 'Lugha',
  languageLevel: 'Kiwango',
  addLanguage: 'Ongeza lugha',
  certifications: 'Vyeti na leseni',
  addCertification: 'Ongeza cheti',
  certName: 'Jina',
  issuer: 'Toleo na',
  year: 'Mwaka',
  addReferee: 'Ongeza mdhamini',
  refereeName: 'Jina',
  refereeTitle: 'Cheo / nafasi',
  organization: 'Shirika',
  refereePhone: 'Simu',
  refereeEmail: 'Barua pepe',
  template: 'Kiolezo',
  color: 'Rangi kuu',
  font: 'Fonti',
  paper: 'Ukubwa wa karatasi',
  a4: 'A4',
  letter: 'US Letter',
  downloadPdf: 'Pakua PDF',
  downloadDocx: 'Pakua DOCX (Premium)',
  working: 'Tunaandaa faili yako…',
  premiumNotice: 'Upakuaji wa DOCX ni huduma ya premium. Boresha ili kupakua faili za Word zinazohaririwa na kuondoa kijachini cha toleo la bure.',
  upgrade: 'Boresha',
  premiumTemplate: 'Kiolezo cha premium — boresha ili kukitumia.',
  preview: 'Muhtasari wa moja kwa moja',
  errorEmptyName: 'Tafadhali andika jina lako kamili kabla ya kupakua.',
  errorGeneric: 'Hitilafu imetokea. Tafadhali jaribu tena.',
  optional: 'hiari',
  fontSans: 'Sans (Arial)',
  fontSerif: 'Serif (Georgia)',
  fontModern: 'Modern (Trebuchet)',
  fontClassic: 'Classic (Tahoma)',
  howToName: 'Jinsi ya kutengeneza CV kwa mtengenezaji wa CV wa ZevPdf',
  howToDescription: 'Tengeneza CV inayofaa nchi yako kwa hatua nne na uipakue kama PDF.',
  step1Name: 'Jaza taarifa zako',
  step1Text: 'Jaza tabo za taarifa binafsi, muhtasari, uzoefu, elimu, ujuzi na wadhamini. Ongeza picha tu kama ombi linaitaka.',
  step2Name: 'Chagua kiolezo na muundo',
  step2Text: 'Chagua kiolezo kwenye tabo ya Muundo, kisha weka rangi kuu, fonti na ukubwa wa karatasi (A4 au Letter).',
  step3Name: 'Kagua muhtasari wa moja kwa moja',
  step3Text: 'Soma muhtasari upande wa kulia. Weka CV kuwa ukurasa mmoja au miwili na kagua tarehe na mawasiliano.',
  step4Name: 'Pakua',
  step4Text: 'Bofya Pakua PDF kupata faili ya bure tayari kwa kuchapishwa. Watumiaji wa premium wanaweza pia kupakua DOCX inayohaririwa.',
};

const fr: BuilderStrings = {
  title: 'Créateur de CV',
  subtitle: 'Remplissez vos informations, choisissez un modèle et téléchargez un PDF propre. Rien de ce que vous saisissez n’est stocké sur nos serveurs.',
  tabPersonal: 'Personnel',
  tabSummary: 'Profil',
  tabExperience: 'Expérience',
  tabEducation: 'Formation',
  tabSkills: 'Compétences',
  tabReferees: 'Références',
  tabDesign: 'Design',
  fullName: 'Nom complet',
  jobTitle: 'Titre du poste',
  email: 'E-mail',
  phone: 'Téléphone',
  address: 'Adresse / lieu',
  website: 'Site web (facultatif)',
  linkedin: 'LinkedIn (facultatif)',
  registrationNumber: 'N° d’enregistrement / permis',
  registrationHint: 'ex. numéro d’ordre, conseil infirmier, catégorie de permis',
  dateOfBirth: 'Date de naissance',
  maritalStatus: 'État civil',
  nationality: 'Nationalité',
  photo: 'Photo (facultatif)',
  photoHint: 'Photo type passeport, conservée uniquement dans votre navigateur. Recommandée pour les candidatures publiques.',
  uploadPhoto: 'Téléverser une photo',
  removePhoto: 'Retirer la photo',
  summaryLabel: 'Profil professionnel',
  summaryHint: '3 à 4 phrases : qui vous êtes, vos années d’expérience et vos meilleurs résultats.',
  addExperience: 'Ajouter une expérience',
  remove: 'Supprimer',
  role: 'Poste / fonction',
  employer: 'Employeur',
  location: 'Lieu',
  start: 'Début (MM/AAAA)',
  end: 'Fin (MM/AAAA)',
  endHint: 'Laissez vide s’il s’agit de votre poste actuel.',
  bullets: 'Réalisations / missions',
  addBullet: 'Ajouter une ligne',
  addEducation: 'Ajouter une formation',
  qualification: 'Diplôme',
  institution: 'Établissement',
  details: 'Détails (mention, honneurs…)',
  skillsLabel: 'Compétences',
  skillsHint: 'Une compétence par ligne. Reprenez les mots de l’offre d’emploi quand ils sont exacts.',
  addSkill: 'Ajouter une compétence',
  languages: 'Langues',
  languageName: 'Langue',
  languageLevel: 'Niveau',
  addLanguage: 'Ajouter une langue',
  certifications: 'Certifications et permis',
  addCertification: 'Ajouter une certification',
  certName: 'Intitulé',
  issuer: 'Organisme',
  year: 'Année',
  addReferee: 'Ajouter une référence',
  refereeName: 'Nom',
  refereeTitle: 'Titre / fonction',
  organization: 'Organisation',
  refereePhone: 'Téléphone',
  refereeEmail: 'E-mail',
  template: 'Modèle',
  color: 'Couleur d’accent',
  font: 'Police',
  paper: 'Format du papier',
  a4: 'A4',
  letter: 'US Letter',
  downloadPdf: 'Télécharger le PDF',
  downloadDocx: 'Télécharger le DOCX (Premium)',
  working: 'Préparation de votre fichier…',
  premiumNotice: 'L’export DOCX est une fonctionnalité premium. Passez premium pour télécharger des fichiers Word modifiables et retirer le pied de page gratuit.',
  upgrade: 'Passer premium',
  premiumTemplate: 'Modèle premium — passez premium pour l’utiliser.',
  preview: 'Aperçu en direct',
  errorEmptyName: 'Veuillez saisir votre nom complet avant de télécharger.',
  errorGeneric: 'Une erreur est survenue. Veuillez réessayer.',
  optional: 'facultatif',
  fontSans: 'Sans (Arial)',
  fontSerif: 'Serif (Georgia)',
  fontModern: 'Moderne (Trebuchet)',
  fontClassic: 'Classique (Tahoma)',
  howToName: 'Comment créer un CV avec le créateur de CV ZevPdf',
  howToDescription: 'Créez un CV adapté à votre pays en quatre étapes et téléchargez-le en PDF.',
  step1Name: 'Saisissez vos informations',
  step1Text: 'Remplissez les onglets personnel, profil, expérience, formation, compétences et références. N’ajoutez une photo que si la candidature l’exige.',
  step2Name: 'Choisissez un modèle et un style',
  step2Text: 'Choisissez un modèle dans l’onglet Design, puis la couleur d’accent, la police et le format (A4 ou Letter).',
  step3Name: 'Vérifiez l’aperçu en direct',
  step3Text: 'Lisez l’aperçu à droite. Gardez le CV sur une ou deux pages et vérifiez les dates et coordonnées.',
  step4Name: 'Téléchargez',
  step4Text: 'Cliquez sur Télécharger le PDF pour un fichier gratuit prêt à imprimer. Les utilisateurs premium peuvent aussi télécharger un DOCX modifiable.',
};

const STRINGS: Record<CvLocale, BuilderStrings> = { en, sw, fr };

export function builderStrings(locale: CvLocale): BuilderStrings {
  return STRINGS[locale] ?? en;
}