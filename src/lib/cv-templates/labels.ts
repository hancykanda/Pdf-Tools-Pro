/**
 * Section labels used inside rendered CV documents, keyed by locale.
 * These are document headings (not UI chrome), kept with the templates so
 * renderCvHtml stays a pure function with no server-only imports.
 */
import type { CvLocale } from './types';

export interface CvLabels {
  summary: string;
  experience: string;
  education: string;
  skills: string;
  referees: string;
  certifications: string;
  languages: string;
  personal: string;
  dateOfBirth: string;
  maritalStatus: string;
  nationality: string;
  registration: string;
  phone: string;
  email: string;
  address: string;
  present: string;
  level: string;
}

export const CV_LABELS: Record<CvLocale, CvLabels> = {
  en: {
    summary: 'Professional Summary',
    experience: 'Work Experience',
    education: 'Education',
    skills: 'Key Skills',
    referees: 'Referees',
    certifications: 'Certifications & Licences',
    languages: 'Languages',
    personal: 'Personal Details',
    dateOfBirth: 'Date of Birth',
    maritalStatus: 'Marital Status',
    nationality: 'Nationality',
    registration: 'Registration No.',
    phone: 'Phone',
    email: 'Email',
    address: 'Address',
    present: 'Present',
    level: 'Level',
  },
  sw: {
    summary: 'Muhtasari wa Kitaaluma',
    experience: 'Uzoefu wa Kazi',
    education: 'Elimu',
    skills: 'Ujuzi Muhimu',
    referees: 'Wadhamini',
    certifications: 'Vyeti na Leseni',
    languages: 'Lugha',
    personal: 'Taarifa Binafsi',
    dateOfBirth: 'Tarehe ya Kuzaliwa',
    maritalStatus: 'Hali ya Ndoa',
    nationality: 'Utaifa',
    registration: 'Namba ya Usajili',
    phone: 'Simu',
    email: 'Barua pepe',
    address: 'Anwani',
    present: 'Hadi sasa',
    level: 'Kiwango',
  },
  fr: {
    summary: 'Profil professionnel',
    experience: 'Expérience professionnelle',
    education: 'Formation',
    skills: 'Compétences clés',
    referees: 'Références',
    certifications: 'Certifications et permis',
    languages: 'Langues',
    personal: 'Informations personnelles',
    dateOfBirth: 'Date de naissance',
    maritalStatus: 'État civil',
    nationality: 'Nationalité',
    registration: 'N° d’enregistrement',
    phone: 'Téléphone',
    email: 'E-mail',
    address: 'Adresse',
    present: 'Présent',
    level: 'Niveau',
  },
};

export function cvLabels(locale: CvLocale): CvLabels {
  return CV_LABELS[locale] ?? CV_LABELS.en;
}