/**
 * Localized sample CV data used for template previews and builder prefill.
 * All sample people, employers and documents are fictional; example.com is
 * used for any sample web address (IANA-reserved for documentation).
 */
import type {
  CvCountry,
  CvData,
  CvLocale,
  CvReferee,
  LString,
} from './types';

export type SampleRole =
  | 'generic'
  | 'teacher'
  | 'accountant'
  | 'nurse'
  | 'driver'
  | 'graduate'
  | 'it'
  | 'ngo';

export const SAMPLE_ROLE_BY_SLUG: Record<string, SampleRole> = {
  azurill: 'generic',
  onyx: 'generic',
  'ats-classic': 'generic',
  'en-ats': 'generic',
  'tz-public': 'generic',
  teacher: 'teacher',
  accountant: 'accountant',
  nurse: 'nurse',
  driver: 'driver',
  graduate: 'graduate',
  it: 'it',
  ngo: 'ngo',
};

function t(text: LString, locale: CvLocale): string {
  return text[locale] ?? text.en;
}

interface CountryPerson {
  name: string;
  address: string;
  phone: string;
  email: string;
  nationality: LString;
  university: string;
  teacherCollege: string;
  nursingSchool: string;
  school: string;
  referee1: string;
  referee2: string;
  referee3: string;
}

const PEOPLE: Record<CvCountry, CountryPerson> = {
  tz: {
    name: 'Amina Joseph Mwakasege',
    address: 'Kinondoni, Dar es Salaam',
    phone: '+255 712 345 678',
    email: 'amina.mwakasege@example.com',
    nationality: { en: 'Tanzanian', sw: 'Mtanzania', fr: 'Tanzanienne' },
    university: 'University of Dar es Salaam',
    teacherCollege: 'Patandi Teachers’ College',
    nursingSchool: 'Muhimbili School of Nursing',
    school: 'Ilboru Secondary School',
    referee1: 'Joseph Mwakasege',
    referee2: 'Dkt. Neema Lyimo',
    referee3: 'Baraka Mfinanga',
  },
  ke: {
    name: 'Grace Wanjiku Kamau',
    address: 'Nairobi, Kenya',
    phone: '+254 712 345 678',
    email: 'grace.kamau@example.com',
    nationality: { en: 'Kenyan', sw: 'Mkenya', fr: 'Kényane' },
    university: 'Kenyatta University',
    teacherCollege: 'Kagumo Teachers’ Training College',
    nursingSchool: 'Kenya Medical Training College',
    school: 'Lenana School',
    referee1: 'Peter Kamau Njoroge',
    referee2: 'Dr. Alice Wambui',
    referee3: 'Samuel Otieno',
  },
  ug: {
    name: 'Daniel Okello Mugisha',
    address: 'Kampala, Uganda',
    phone: '+256 772 345 678',
    email: 'daniel.mugisha@example.com',
    nationality: { en: 'Ugandan', sw: 'Muganda', fr: 'Ougandais' },
    university: 'Makerere University',
    teacherCollege: 'Kyambogo University',
    nursingSchool: 'Mulago School of Nursing',
    school: 'Kololo Secondary School',
    referee1: 'Robert Okello',
    referee2: 'Dr. Sarah Nabirye',
    referee3: 'James Ssemanda',
  },
  rw: {
    name: 'Claudine Uwase Ingabire',
    address: 'Kigali, Rwanda',
    phone: '+250 788 345 678',
    email: 'claudine.uwase@example.com',
    nationality: { en: 'Rwandan', sw: 'Mnyarwanda', fr: 'Rwandaise' },
    university: 'University of Rwanda',
    teacherCollege: 'TTC Save',
    nursingSchool: 'University of Rwanda — School of Nursing',
    school: 'Lycée de Kigali',
    referee1: 'Jean-Baptiste Habimana',
    referee2: 'Dr. Alice Mukamana',
    referee3: 'Eric Niyonzima',
  },
  ng: {
    name: 'Chiamaka Adaeze Okafor',
    address: 'Lagos, Nigeria',
    phone: '+234 803 345 678',
    email: 'chiamaka.okafor@example.com',
    nationality: { en: 'Nigerian', sw: 'Mnigeria', fr: 'Nigériane' },
    university: 'University of Lagos',
    teacherCollege: 'Federal College of Education, Zaria',
    nursingSchool: 'LUTH School of Nursing',
    school: 'King’s College Lagos',
    referee1: 'Emeka Okafor',
    referee2: 'Dr. Funke Adeyemi',
    referee3: 'Musa Bello',
  },
  za: {
    name: 'Thandiwe Nomsa Dlamini',
    address: 'Johannesburg, South Africa',
    phone: '+27 82 345 678',
    email: 'thandiwe.dlamini@example.com',
    nationality: { en: 'South African', sw: 'Mwanafrika Kusini', fr: 'Sud-Africaine' },
    university: 'University of Cape Town',
    teacherCollege: 'University of Johannesburg',
    nursingSchool: 'Netcare Education',
    school: 'Johannesburg Secondary School',
    referee1: 'Sipho Dlamini',
    referee2: 'Dr. Karen van Wyk',
    referee3: 'Lerato Mokoena',
  },
  intl: {
    name: 'Alex Morgan',
    address: 'Remote / International',
    phone: '+1 555 010 2030',
    email: 'alex.morgan@example.com',
    nationality: { en: 'International', sw: 'Kimataifa', fr: 'Internationale' },
    university: 'International University',
    teacherCollege: 'International Teacher Training College',
    nursingSchool: 'International School of Nursing',
    school: 'International Secondary School',
    referee1: 'Jordan Lee',
    referee2: 'Dr. Sam Rivera',
    referee3: 'Taylor Brooks',
  },
};

const REGISTRATION: Record<CvCountry, Record<string, string>> = {
  tz: { teacher: 'TSC/2019/45211', nurse: 'TNMC/2018/2214', driver: 'DL/2016/88321' },
  ke: { teacher: 'TSC/2018/77320', nurse: 'NCK/2018/2214', driver: 'DL/2016/88321' },
  ug: { teacher: 'REG/2019/1182', nurse: 'UNMC/2018/2214', driver: 'DL/2016/88321' },
  rw: { teacher: 'ENR/2018/9041', nurse: 'NC/2018/2214', driver: 'DL/2016/88321' },
  ng: { teacher: 'TRCN/2019/33210', nurse: 'NMCN/2018/2214', driver: 'DL/2016/88321' },
  za: { teacher: 'SACE/2018/5521', nurse: 'SANC/2018/2214', driver: 'DL/2016/88321' },
  intl: { teacher: 'REG/2019/0091', nurse: 'NC/2018/2214', driver: 'DL/2016/88321' },
};

interface RoleSample {
  jobTitle: LString;
  summary: LString;
  experience: {
    role: LString;
    employer: string;
    start: string;
    end: string;
    bullets: LString[];
  }[];
  education: {
    qualification: LString;
    institution: 'university' | 'teacherCollege' | 'nursingSchool' | 'school';
    start: string;
    end: string;
    details?: LString;
  }[];
  skills: LString[];
  certifications?: { name: LString; issuer: string; year: string }[];
  languages?: { name: string; level: LString }[];
}

const GENERIC: RoleSample = {
  jobTitle: {
    en: 'Operations Officer',
    sw: 'Afisa Uendeshaji',
    fr: 'Chargée des opérations',
  },
  summary: {
    en: 'Organised operations officer with six years of experience coordinating teams, budgets and reporting. Known for accurate record keeping, clear communication and meeting deadlines in busy environments.',
    sw: 'Afisa uendeshaji mwenye uzoefu wa miaka sita wa kuratibu timu, bajeti na ripoti. Anajulikana kwa utunzaji sahihi wa kumbukumbu, mawasiliano mazuri na kukamilisha kazi kwa wakati.',
    fr: 'Chargée des opérations organisée, avec six ans d’expérience dans la coordination d’équipes, de budgets et de rapports. Reconnue pour la précision des dossiers, une communication claire et le respect des délais.',
  },
  experience: [
    {
      role: { en: 'Operations Officer', sw: 'Afisa Uendeshaji', fr: 'Chargée des opérations' },
      employer: 'Horizon Logistics Ltd',
      start: '02/2021',
      end: '',
      bullets: [
        {
          en: 'Coordinate daily schedules for a team of 12 staff and track delivery targets.',
          sw: 'Kuratibu ratiba za kila siku za timu ya wafanyakazi 12 na kufuatilia malengo ya utoaji.',
          fr: 'Coordonner les plannings quotidiens d’une équipe de 12 personnes et suivre les objectifs de livraison.',
        },
        {
          en: 'Prepare monthly reports and reconcile operating budgets of up to USD 40,000.',
          sw: 'Kuandaa ripoti za kila mwezi na kulinganisha bajeti za uendeshaji hadi USD 40,000.',
          fr: 'Préparer les rapports mensuels et rapprocher des budgets de fonctionnement jusqu’à 40 000 USD.',
        },
      ],
    },
    {
      role: { en: 'Administrative Assistant', sw: 'Msaidizi wa Utawala', fr: 'Assistante administrative' },
      employer: 'Lakeview Trading Co.',
      start: '01/2018',
      end: '01/2021',
      bullets: [
        {
          en: 'Managed records, correspondence and meeting minutes for three departments.',
          sw: 'Kusimamia kumbukumbu, barua na kumbukumbu za mikutano kwa idara tatu.',
          fr: 'Gérer les dossiers, le courrier et les comptes rendus de réunion de trois services.',
        },
        {
          en: 'Introduced a filing checklist that reduced document retrieval time by half.',
          sw: 'Kuanzisha orodha ya ukaguzi wa faili iliyopunguza muda wa kutafuta nyaraka kwa nusu.',
          fr: 'Mettre en place une liste de contrôle de classement qui a réduit de moitié le temps de recherche des documents.',
        },
      ],
    },
  ],
  education: [
    {
      qualification: {
        en: 'Bachelor of Business Administration',
        sw: 'Shahada ya Usimamizi wa Biashara',
        fr: 'Licence en gestion des entreprises',
      },
      institution: 'university',
      start: '2014',
      end: '2017',
    },
  ],
  skills: [
    { en: 'Team coordination', sw: 'Uratibu wa timu', fr: 'Coordination d’équipe' },
    { en: 'Budget tracking', sw: 'Ufuatiliaji wa bajeti', fr: 'Suivi budgétaire' },
    { en: 'Report writing', sw: 'Uandishi wa ripoti', fr: 'Rédaction de rapports' },
    { en: 'Record keeping', sw: 'Utunzaji wa kumbukumbu', fr: 'Tenue de dossiers' },
    { en: 'Microsoft Excel', sw: 'Microsoft Excel', fr: 'Microsoft Excel' },
    { en: 'Customer service', sw: 'Huduma kwa wateja', fr: 'Service client' },
  ],
};

const TEACHER: RoleSample = {
  jobTitle: {
    en: 'Primary School Teacher',
    sw: 'Mwalimu wa Shule ya Msingi',
    fr: 'Institutrice',
  },
  summary: {
    en: 'Patient primary school teacher with five years of classroom experience in literacy and numeracy. Skilled at lesson planning, continuous assessment and supporting learners of mixed abilities.',
    sw: 'Mwalimu wa shule ya msingi mwenye subira na uzoefu wa miaka mitano ya kufundisha kusoma, kuandika na hesabu. Ana ujuzi wa kuandaa mipango ya masomo, tathmini endelevu na kusaidia wanafunzi wa uwezo tofauti.',
    fr: 'Institutrice patiente avec cinq ans d’expérience en classe en lecture, écriture et calcul. Compétente en préparation de leçons, en évaluation continue et en accompagnement d’élèves de niveaux variés.',
  },
  experience: [
    {
      role: { en: 'Class Teacher', sw: 'Mwalimu wa Darasa', fr: 'Enseignante titulaire' },
      employer: 'Sunrise Primary School',
      start: '01/2020',
      end: '',
      bullets: [
        {
          en: 'Teach literacy and numeracy to a class of 45 pupils, preparing weekly lesson plans.',
          sw: 'Kufundisha kusoma, kuandika na hesabu kwa darasa la wanafunzi 45, na kuandaa mipango ya masomo ya kila wiki.',
          fr: 'Enseigner la lecture, l’écriture et le calcul à une classe de 45 élèves et préparer des plans de leçons hebdomadaires.',
        },
        {
          en: 'Raised average reading scores by 18% through small-group reading sessions.',
          sw: 'Kuinua wastani wa alama za kusoma kwa 18% kupitia vipindi vya kusoma katika vikundi vidogo.',
          fr: 'Améliorer de 18 % les scores moyens de lecture grâce à des séances de lecture en petits groupes.',
        },
      ],
    },
    {
      role: { en: 'Teaching Assistant', sw: 'Msaidizi wa Ualimu', fr: 'Assistante pédagogique' },
      employer: 'Greenhill Primary School',
      start: '02/2018',
      end: '12/2019',
      bullets: [
        {
          en: 'Supported classroom activities and prepared learning materials for three teachers.',
          sw: 'Kusaidia shughuli za darasani na kuandaa vifaa vya kujifunzia kwa walimu watatu.',
          fr: 'Soutenir les activités en classe et préparer le matériel pédagogique de trois enseignants.',
        },
        {
          en: 'Recorded attendance and assessment results in the school register.',
          sw: 'Kurekodi mahudhurio na matokeo ya tathmini katika daftari la shule.',
          fr: 'Consigner les présences et les résultats d’évaluation dans le registre de l’école.',
        },
      ],
    },
  ],
  education: [
    {
      qualification: {
        en: 'Diploma in Primary Education',
        sw: 'Stashahada ya Ualimu wa Msingi',
        fr: 'Diplôme en enseignement primaire',
      },
      institution: 'teacherCollege',
      start: '2015',
      end: '2017',
    },
  ],
  skills: [
    { en: 'Lesson planning', sw: 'Kuandaa mipango ya masomo', fr: 'Préparation de leçons' },
    { en: 'Classroom management', sw: 'Usimamizi wa darasa', fr: 'Gestion de classe' },
    { en: 'Continuous assessment', sw: 'Tathmini endelevu', fr: 'Évaluation continue' },
    { en: 'Kiswahili & English', sw: 'Kiswahili na Kiingereza', fr: 'Kiswahili et anglais' },
    { en: 'Record keeping', sw: 'Utunzaji wa kumbukumbu', fr: 'Tenue de dossiers' },
    { en: 'Child safeguarding', sw: 'Ulinzi wa watoto', fr: 'Protection de l’enfance' },
  ],
  certifications: [
    {
      name: { en: 'Teaching Licence', sw: 'Leseni ya Ualimu', fr: 'Licence d’enseignement' },
      issuer: 'National Teaching Council',
      year: '2019',
    },
  ],
};

const ACCOUNTANT: RoleSample = {
  jobTitle: { en: 'Accountant', sw: 'Mhasibu', fr: 'Comptable' },
  summary: {
    en: 'Detail-oriented accountant with four years of experience in bookkeeping, reconciliations and tax filings. Confident with spreadsheets and accounting software, and committed to accurate, on-time reporting.',
    sw: 'Mhasibu makini mwenye uzoefu wa miaka minne wa uwekaji vitabu, ulinganishaji na uwasilishaji wa kodi. Ana ujuzi wa programu za uhasibu, na kujitolea kwa ripoti sahihi na za wakati.',
    fr: 'Comptable rigoureuse avec quatre ans d’expérience en tenue de livres, rapprochements et déclarations fiscales. À l’aise avec les tableurs et les logiciels comptables, attachée à des rapports exacts et ponctuels.',
  },
  experience: [
    {
      role: { en: 'Accountant', sw: 'Mhasibu', fr: 'Comptable' },
      employer: 'Meridian Supplies Ltd',
      start: '03/2021',
      end: '',
      bullets: [
        {
          en: 'Maintain ledgers and prepare monthly management accounts for two branches.',
          sw: 'Kutunza vitabu vya hesabu na kuandaa akaunti za usimamizi za kila mwezi kwa matawi mawili.',
          fr: 'Tenir les grands livres et préparer les comptes de gestion mensuels de deux succursales.',
        },
        {
          en: 'Reconcile bank statements and file VAT returns before statutory deadlines.',
          sw: 'Kulinganisha taarifa za benki na kuwasilisha marejesho ya VAT kabla ya tarehe za kisheria.',
          fr: 'Rapprocher les relevés bancaires et déposer les déclarations de TVA avant les échéances légales.',
        },
      ],
    },
    {
      role: { en: 'Accounts Assistant', sw: 'Msaidizi wa Hesabu', fr: 'Assistante comptable' },
      employer: 'Brightstar Retail',
      start: '01/2019',
      end: '02/2021',
      bullets: [
        {
          en: 'Processed invoices and payments, keeping the petty cash record balanced.',
          sw: 'Kuchakata ankara na malipo, na kuweka kumbukumbu ya fedha taslimu sawa.',
          fr: 'Traiter les factures et les paiements en maintenant la petite caisse équilibrée.',
        },
        {
          en: 'Supported the annual audit by preparing schedules and supporting documents.',
          sw: 'Kusaidia ukaguzi wa mwaka kwa kuandaa jedwali na nyaraka za usaidizi.',
          fr: 'Soutenir l’audit annuel en préparant les tableaux et les pièces justificatives.',
        },
      ],
    },
  ],
  education: [
    {
      qualification: {
        en: 'Bachelor of Commerce (Accounting)',
        sw: 'Shahada ya Biashara (Uhasibu)',
        fr: 'Licence en commerce (comptabilité)',
      },
      institution: 'university',
      start: '2015',
      end: '2018',
    },
  ],
  skills: [
    { en: 'Bookkeeping', sw: 'Uwekaji vitabu', fr: 'Tenue de livres' },
    { en: 'Bank reconciliation', sw: 'Ulinganishaji wa benki', fr: 'Rapprochement bancaire' },
    { en: 'VAT & PAYE filings', sw: 'Uwasilishaji wa VAT na PAYE', fr: 'Déclarations TVA et PAYE' },
    { en: 'Excel & accounting software', sw: 'Excel na programu za uhasibu', fr: 'Excel et logiciels comptables' },
    { en: 'Budget tracking', sw: 'Ufuatiliaji wa bajeti', fr: 'Suivi budgétaire' },
    { en: 'Financial reporting', sw: 'Ripoti za kifedha', fr: 'Reporting financier' },
  ],
  certifications: [
    { name: { en: 'CPA Part II', sw: 'CPA Sehemu ya II', fr: 'CPA partie II' }, issuer: 'National Accountancy Board', year: '2022' },
  ],
};

const NURSE: RoleSample = {
  jobTitle: { en: 'Registered Nurse', sw: 'Muuguzi Msajiliwa', fr: 'Infirmière diplômée' },
  summary: {
    en: 'Compassionate registered nurse with five years of ward experience in patient assessment, medication administration and infection prevention. Calm under pressure and focused on patient safety.',
    sw: 'Muuguzi msajiliwa mwenye huruma na uzoefu wa miaka mitano ya kazi ya wodi katika tathmini ya wagonjwa, utoaji wa dawa na kuzuia maambukizi. Mtulivu wakati wa shinikizo na kuzingatia usalama wa mgonjwa.',
    fr: 'Infirmière diplômée compatissante, avec cinq ans d’expérience en service : évaluation des patients, administration des médicaments et prévention des infections. Calme sous pression, centrée sur la sécurité du patient.',
  },
  experience: [
    {
      role: { en: 'Registered Nurse', sw: 'Muuguzi Msajiliwa', fr: 'Infirmière' },
      employer: 'City General Hospital',
      start: '06/2020',
      end: '',
      bullets: [
        {
          en: 'Assess and monitor up to 12 patients per shift, recording observations accurately.',
          sw: 'Kutathmini na kufuatilia hadi wagonjwa 12 kwa zamu, na kurekodi uchunguzi kwa usahihi.',
          fr: 'Évaluer et surveiller jusqu’à 12 patients par garde, en consignant les observations avec précision.',
        },
        {
          en: 'Administer medications and dressings following infection-prevention protocols.',
          sw: 'Kutoa dawa na kubadilisha vipandikio kwa kufuata itifaki za kuzuia maambukizi.',
          fr: 'Administrer les médicaments et les pansements selon les protocoles de prévention des infections.',
        },
      ],
    },
    {
      role: { en: 'Nurse Intern', sw: 'Muuguzi Mwanafunzi', fr: 'Infirmière stagiaire' },
      employer: 'District Health Centre',
      start: '01/2019',
      end: '05/2020',
      bullets: [
        {
          en: 'Rotated through maternity, paediatric and outpatient departments.',
          sw: 'Kuzunguka idara za uzazi, watoto na wagonjwa wa nje.',
          fr: 'Effectuer des rotations en maternité, pédiatrie et consultations externes.',
        },
        {
          en: 'Supported immunisation clinics and community health education.',
          sw: 'Kusaidia kliniki za chanjo na elimu ya afya ya jamii.',
          fr: 'Soutenir les cliniques de vaccination et l’éducation sanitaire communautaire.',
        },
      ],
    },
  ],
  education: [
    {
      qualification: {
        en: 'Diploma in Nursing',
        sw: 'Stashahada ya Uuguzi',
        fr: 'Diplôme en soins infirmiers',
      },
      institution: 'nursingSchool',
      start: '2015',
      end: '2018',
    },
  ],
  skills: [
    { en: 'Patient assessment', sw: 'Tathmini ya mgonjwa', fr: 'Évaluation du patient' },
    { en: 'Medication administration', sw: 'Utoaji wa dawa', fr: 'Administration des médicaments' },
    { en: 'Infection prevention', sw: 'Kuzuia maambukizi', fr: 'Prévention des infections' },
    { en: 'Wound care', sw: 'Utunzaji wa vidonda', fr: 'Soins des plaies' },
    { en: 'Patient records', sw: 'Kumbukumbu za wagonjwa', fr: 'Dossiers patients' },
    { en: 'Team communication', sw: 'Mawasiliano ya timu', fr: 'Communication d’équipe' },
  ],
  certifications: [
    { name: { en: 'Basic Life Support (BLS)', sw: 'Msaada wa Msingi wa Uhai (BLS)', fr: 'Réanimation de base (BLS)' }, issuer: 'National Resuscitation Council', year: '2023' },
  ],
};

const DRIVER: RoleSample = {
  jobTitle: { en: 'Professional Driver', sw: 'Dereva wa Kitaaluma', fr: 'Chauffeur professionnel' },
  summary: {
    en: 'Reliable professional driver with seven years of accident-free driving for staff transport and deliveries. Holds a clean licence, knows vehicle checks and plans routes to keep time.',
    sw: 'Dereva wa kitaaluma wa kuaminika mwenye uzoefu wa miaka saba wa udereva bila ajali kwa usafirishaji wa wafanyakazi na mizigo. Ana leseni safi, anajua ukaguzi wa gari na hupanga njia ili kufika kwa wakati.',
    fr: 'Chauffeur professionnel fiable, avec sept ans de conduite sans accident pour le transport du personnel et les livraisons. Permis en règle, maîtrise des vérifications du véhicule et planification d’itinéraires ponctuels.',
  },
  experience: [
    {
      role: { en: 'Company Driver', sw: 'Dereva wa Kampuni', fr: 'Chauffeur d’entreprise' },
      employer: 'Horizon Logistics Ltd',
      start: '04/2019',
      end: '',
      bullets: [
        {
          en: 'Transport staff and goods safely, completing daily vehicle checklists.',
          sw: 'Kusafirisha wafanyakazi na mizigo kwa usalama, na kukamilisha orodha za ukaguzi wa gari kila siku.',
          fr: 'Transporter le personnel et les marchandises en sécurité, avec des listes de contrôle quotidiennes du véhicule.',
        },
        {
          en: 'Plan routes to avoid delays and keep accurate trip and fuel logs.',
          sw: 'Kupanga njia ili kuepuka ucheleweshaji na kuweka kumbukumbu sahihi za safari na mafuta.',
          fr: 'Planifier les itinéraires pour éviter les retards et tenir des journaux précis de trajets et de carburant.',
        },
      ],
    },
    {
      role: { en: 'Delivery Driver', sw: 'Dereva wa Utoaji Mizigo', fr: 'Chauffeur-livreur' },
      employer: 'QuickMove Couriers',
      start: '02/2016',
      end: '03/2019',
      bullets: [
        {
          en: 'Delivered up to 40 parcels per day and collected proof of delivery.',
          sw: 'Kutoa hadi vifurushi 40 kwa siku na kukusanya ushahidi wa uwasilishaji.',
          fr: 'Livrer jusqu’à 40 colis par jour et recueillir les preuves de livraison.',
        },
        {
          en: 'Handled cash-on-delivery payments and reconciled them each evening.',
          sw: 'Kushughulikia malipo ya fedha wakati wa uwasilishaji na kuyalinganisha kila jioni.',
          fr: 'Gérer les paiements à la livraison et les rapprocher chaque soir.',
        },
      ],
    },
  ],
  education: [
    {
      qualification: {
        en: 'Secondary School Certificate',
        sw: 'Cheti cha Elimu ya Sekondari',
        fr: 'Diplôme d’études secondaires',
      },
      institution: 'school',
      start: '2010',
      end: '2013',
    },
  ],
  skills: [
    { en: 'Defensive driving', sw: 'Udereva wa kujilinda', fr: 'Conduite préventive' },
    { en: 'Route planning', sw: 'Upangaji wa njia', fr: 'Planification d’itinéraires' },
    { en: 'Vehicle checks', sw: 'Ukaguzi wa gari', fr: 'Vérifications du véhicule' },
    { en: 'Time management', sw: 'Usimamizi wa muda', fr: 'Gestion du temps' },
    { en: 'Cargo handling', sw: 'Ushughulikiaji wa mizigo', fr: 'Manutention' },
    { en: 'Customer service', sw: 'Huduma kwa wateja', fr: 'Service client' },
  ],
  certifications: [
    { name: { en: 'Defensive Driving Course', sw: 'Kozi ya Udereva wa Kujilinda', fr: 'Stage de conduite préventive' }, issuer: 'Road Safety Institute', year: '2021' },
    { name: { en: 'Class C+E Driving Licence', sw: 'Leseni ya Udereva Daraja C+E', fr: 'Permis de conduire C+E' }, issuer: 'Licensing Authority', year: '2016' },
  ],
};

const GRADUATE: RoleSample = {
  jobTitle: { en: 'Graduate Trainee', sw: 'Mhitimu Mwanafunzi', fr: 'Jeune diplômée (stagiaire)' },
  summary: {
    en: 'Motivated business graduate seeking a trainee role. Strong analytical skills from coursework and two internships, with a willingness to learn fast and contribute from day one.',
    sw: 'Mhitimu wa biashara mwenye motisha anayetafuta nafasi ya mafunzo. Ana ujuzi thabiti wa uchambuzi kutoka masomo na mafunzo ya kazi mara mbili, na yuko tayari kujifunza haraka na kuchangia kuanzia siku ya kwanza.',
    fr: 'Jeune diplômée en gestion motivée, à la recherche d’un poste de stagiaire. Solides compétences analytiques acquises en cours et lors de deux stages, prête à apprendre vite et à contribuer dès le premier jour.',
  },
  experience: [
    {
      role: {
        en: 'Intern — Finance Department',
        sw: 'Mwanafunzi wa Kazi — Idara ya Fedha',
        fr: 'Stagiaire — service financier',
      },
      employer: 'Meridian Supplies Ltd',
      start: '06/2023',
      end: '12/2023',
      bullets: [
        {
          en: 'Assisted with invoice checks and monthly budget summaries.',
          sw: 'Kusaidia ukaguzi wa ankara na muhtasari wa bajeti ya kila mwezi.',
          fr: 'Aider à la vérification des factures et aux synthèses budgétaires mensuelles.',
        },
        {
          en: 'Prepared spreadsheet reports used in weekly team meetings.',
          sw: 'Kuandaa ripoti za hutuba zilizotumika katika mikutano ya timu ya kila wiki.',
          fr: 'Préparer des rapports tableur utilisés lors des réunions hebdomadaires.',
        },
      ],
    },
    {
      role: {
        en: 'Volunteer — Community Project',
        sw: 'Kujitolea — Mradi wa Jamii',
        fr: 'Bénévole — projet communautaire',
      },
      employer: 'Youth Development Trust',
      start: '01/2022',
      end: '05/2023',
      bullets: [
        {
          en: 'Helped organise two community events with 100+ attendees.',
          sw: 'Kusaidia kuandaa matukio mawili ya jamii yenye washiriki zaidi ya 100.',
          fr: 'Aider à organiser deux événements communautaires de plus de 100 participants.',
        },
        {
          en: 'Kept attendance records and wrote short event summaries.',
          sw: 'Kutunza kumbukumbu za mahudhurio na kuandaa muhtasari mfupi wa matukio.',
          fr: 'Tenir les listes de présence et rédiger de courts comptes rendus.',
        },
      ],
    },
  ],
  education: [
    {
      qualification: {
        en: 'Bachelor of Business Administration',
        sw: 'Shahada ya Usimamizi wa Biashara',
        fr: 'Licence en gestion des entreprises',
      },
      institution: 'university',
      start: '2019',
      end: '2023',
      details: {
        en: 'Second Class Honours (Upper Division)',
        sw: 'Daraja la Pili la Heshima (Juu)',
        fr: 'Mention assez bien',
      },
    },
  ],
  skills: [
    { en: 'Research & analysis', sw: 'Utafiti na uchambuzi', fr: 'Recherche et analyse' },
    { en: 'Excel & Word', sw: 'Excel na Word', fr: 'Excel et Word' },
    { en: 'Report writing', sw: 'Uandishi wa ripoti', fr: 'Rédaction de rapports' },
    { en: 'Teamwork', sw: 'Kazi ya timu', fr: 'Travail d’équipe' },
    { en: 'Presentation skills', sw: 'Ujuzi wa uwasilishaji', fr: 'Présentation orale' },
    { en: 'Fast learner', sw: 'Kujifunza haraka', fr: 'Apprentissage rapide' },
  ],
};

const IT: RoleSample = {
  jobTitle: {
    en: 'IT Support Specialist',
    sw: 'Mtaalamu wa Msaada wa TEHAMA',
    fr: 'Technicienne support informatique',
  },
  summary: {
    en: 'Practical IT support specialist with four years of experience resolving hardware, software and network issues. Comfortable supporting non-technical users and documenting fixes for the team.',
    sw: 'Mtaalamu wa msaada wa TEHAMA mwenye uzoefu wa miaka minne wa kutatua matatizo ya maunzi, programu na mtandao. Ana urahisi wa kusaidia watumiaji wasio wa kiufundi na kuandika suluhisho kwa timu.',
    fr: 'Technicienne support informatique pragmatique, avec quatre ans d’expérience dans la résolution de problèmes matériels, logiciels et réseau. À l’aise avec les utilisateurs non techniques et la documentation des solutions.',
  },
  experience: [
    {
      role: { en: 'IT Support Specialist', sw: 'Mtaalamu wa Msaada wa TEHAMA', fr: 'Technicienne support' },
      employer: 'TechBridge Solutions',
      start: '05/2021',
      end: '',
      bullets: [
        {
          en: 'Resolve 30+ support tickets weekly across Windows, printers and networks.',
          sw: 'Kutatua tiketi zaidi ya 30 za msaada kwa wiki katika Windows, printa na mitandao.',
          fr: 'Résoudre plus de 30 tickets par semaine : Windows, imprimantes et réseaux.',
        },
        {
          en: 'Set up laptops and accounts for new staff, cutting onboarding time by a third.',
          sw: 'Kusanidi kompyuta mpakato na akaunti kwa wafanyakazi wapya, na kupunguza muda wa kuanza kazi kwa theluthi.',
          fr: 'Configurer les ordinateurs portables et les comptes des nouveaux employés, réduisant d’un tiers le temps d’intégration.',
        },
      ],
    },
    {
      role: { en: 'Junior Web Developer', sw: 'Msanidi Programu wa Wavuti Mdogo', fr: 'Développeuse web junior' },
      employer: 'Lakeview Trading Co.',
      start: '01/2019',
      end: '04/2021',
      bullets: [
        {
          en: 'Maintained the company website and fixed forms and payment pages.',
          sw: 'Kutunza tovuti ya kampuni na kurekebisha fomu na kurasa za malipo.',
          fr: 'Maintenir le site de l’entreprise et corriger les formulaires et les pages de paiement.',
        },
        {
          en: 'Wrote simple scripts to automate weekly data backups.',
          sw: 'Kuandika hati rahisi za kiotomatiki kwa nakala rudufu za data za kila wiki.',
          fr: 'Écrire des scripts simples pour automatiser les sauvegardes hebdomadaires.'
        },
      ],
    },
  ],
  education: [
    {
      qualification: {
        en: 'Bachelor of Science in Computer Science',
        sw: 'Shahada ya Sayansi ya Kompyuta',
        fr: 'Licence en informatique',
      },
      institution: 'university',
      start: '2015',
      end: '2018',
    },
  ],
  skills: [
    { en: 'Windows & Linux support', sw: 'Msaada wa Windows na Linux', fr: 'Support Windows et Linux' },
    { en: 'Networking (TCP/IP)', sw: 'Mitandao (TCP/IP)', fr: 'Réseaux (TCP/IP)' },
    { en: 'Hardware repair', sw: 'Ukarabati wa maunzi', fr: 'Réparation matérielle' },
    { en: 'HTML, CSS & JavaScript', sw: 'HTML, CSS na JavaScript', fr: 'HTML, CSS et JavaScript' },
    { en: 'Ticketing systems', sw: 'Mifumo ya tiketi', fr: 'Systèmes de tickets' },
    { en: 'Backups & security basics', sw: 'Nakala rudufu na misingi ya usalama', fr: 'Sauvegardes et bases de sécurité' },
  ],
  certifications: [
    { name: { en: 'CompTIA A+', sw: 'CompTIA A+', fr: 'CompTIA A+' }, issuer: 'CompTIA', year: '2022' },
  ],
};

const NGO: RoleSample = {
  jobTitle: { en: 'Programme Officer', sw: 'Afisa Programu', fr: 'Chargée de programme' },
  summary: {
    en: 'Community-focused programme officer with five years of experience in NGO project delivery, monitoring and donor reporting. Experienced in field work, stakeholder meetings and training facilitation.',
    sw: 'Afisa programu anayezingatia jamii mwenye uzoefu wa miaka mitano wa utekelezaji wa miradi ya NGO, ufuatiliaji na ripoti kwa wafadhili. Ana uzoefu wa kazi za uwandani, mikutano ya wadau na uwezeshaji wa mafunzo.',
    fr: 'Chargée de programme tournée vers la communauté, avec cinq ans d’expérience dans la mise en œuvre de projets ONG, le suivi et les rapports aux bailleurs. Expérience du terrain, des réunions multipartites et de l’animation de formations.',
  },
  experience: [
    {
      role: { en: 'Programme Officer', sw: 'Afisa Programu', fr: 'Chargée de programme' },
      employer: 'Community Health Initiative',
      start: '03/2020',
      end: '',
      bullets: [
        {
          en: 'Coordinate health outreach projects reaching 3,000 households per year.',
          sw: 'Kuratibu miradi ya ufikiaji wa afya inayowafikia kaya 3,000 kwa mwaka.',
          fr: 'Coordonner des projets de santé de proximité touchant 3 000 ménages par an.',
        },
        {
          en: 'Prepare quarterly donor reports and track project indicators.',
          sw: 'Kuandaa ripoti za wafadhili za kila robo mwaka na kufuatilia viashiria vya mradi.',
          fr: 'Préparer les rapports trimestriels aux bailleurs et suivre les indicateurs du projet.',
        },
      ],
    },
    {
      role: { en: 'Field Assistant', sw: 'Msaidizi wa Uwandani', fr: 'Assistante de terrain' },
      employer: 'Rural Education Fund',
      start: '01/2018',
      end: '02/2020',
      bullets: [
        {
          en: 'Collected survey data from 12 villages and checked it for accuracy.',
          sw: 'Kukusanya data ya utafiti kutoka vijiji 12 na kuikagua kwa usahihi.',
          fr: 'Collecter les données d’enquête dans 12 villages et en vérifier l’exactitude.',
        },
        {
          en: 'Organised community meetings and translated materials where needed.',
          sw: 'Kuandaa mikutano ya jamii na kutafsiri nyaraka pale ilipohitajika.',
          fr: 'Organiser des réunions communautaires et traduire les supports si nécessaire.',
        },
      ],
    },
  ],
  education: [
    {
      qualification: {
        en: 'Bachelor of Arts in Development Studies',
        sw: 'Shahada ya Sanaa katika Masomo ya Maendeleo',
        fr: 'Licence en études du développement',
      },
      institution: 'university',
      start: '2014',
      end: '2017',
    },
  ],
  skills: [
    { en: 'Project coordination', sw: 'Uratibu wa miradi', fr: 'Coordination de projets' },
    { en: 'Monitoring & evaluation', sw: 'Ufuatiliaji na tathmini', fr: 'Suivi et évaluation' },
    { en: 'Donor reporting', sw: 'Ripoti kwa wafadhili', fr: 'Rapports aux bailleurs' },
    { en: 'Community mobilisation', sw: 'Uhamasishaji wa jamii', fr: 'Mobilisation communautaire' },
    { en: 'Training facilitation', sw: 'Uwezeshaji wa mafunzo', fr: 'Animation de formations' },
    { en: 'Data collection', sw: 'Ukusanyaji wa data', fr: 'Collecte de données' },
  ],
  languages: [
    { name: 'Kiswahili', level: { en: 'Native', sw: 'Lugha ya mama', fr: 'Langue maternelle' } },
    { name: 'English', level: { en: 'Fluent', sw: 'Ufasaha', fr: 'Courant' } },
    { name: 'French', level: { en: 'Basic', sw: 'Msingi', fr: 'Notions' } },
  ],
};

const ROLE_SAMPLES: Record<SampleRole, RoleSample> = {
  generic: GENERIC,
  teacher: TEACHER,
  accountant: ACCOUNTANT,
  nurse: NURSE,
  driver: DRIVER,
  graduate: GRADUATE,
  it: IT,
  ngo: NGO,
};

const MARITAL: LString = { en: 'Married', sw: 'Ameolewa', fr: 'Mariée' };

/** Build a complete, localized sample CV for a role, country and locale. */
export function buildSampleData(
  role: SampleRole,
  country: CvCountry,
  locale: CvLocale,
): CvData {
  const person = PEOPLE[country] ?? PEOPLE.intl;
  const sample = ROLE_SAMPLES[role] ?? GENERIC;

  const referees: CvReferee[] = [
    {
      name: person.referee1,
      title: t({ en: 'Operations Manager', sw: 'Meneja Uendeshaji', fr: 'Responsable des opérations' }, locale),
      organization: 'Lakeview Trading Co.',
      phone: person.phone.replace(/\d{3}$/, '901'),
      email: 'referee1@example.com',
    },
    {
      name: person.referee2,
      title: t({ en: 'Dean of Students', sw: 'Mkuu wa Wanafunzi', fr: 'Doyenne des étudiants' }, locale),
      organization: person.university,
      phone: person.phone.replace(/\d{3}$/, '902'),
      email: 'referee2@example.com',
    },
    {
      name: person.referee3,
      title: t({ en: 'Ward Executive Officer', sw: 'Afisa Mtendaji wa Kata', fr: 'Agent exécutif du quartier' }, locale),
      organization: t({ en: 'Local Government Office', sw: 'Ofisi ya Serikali ya Mtaa', fr: 'Bureau de l’administration locale' }, locale),
      phone: person.phone.replace(/\d{3}$/, '903'),
      email: 'referee3@example.com',
    },
  ];

  const data: CvData = {
    fullName: person.name,
    jobTitle: t(sample.jobTitle, locale),
    email: person.email,
    phone: person.phone,
    address: person.address,
    summary: t(sample.summary, locale),
    experience: sample.experience.map((job) => ({
      role: t(job.role, locale),
      employer: job.employer,
      start: job.start,
      end: job.end,
      bullets: job.bullets.map((b) => t(b, locale)),
    })),
    education: sample.education.map((ed) => ({
      qualification: t(ed.qualification, locale),
      institution: person[ed.institution],
      start: ed.start,
      end: ed.end,
      details: ed.details ? t(ed.details, locale) : undefined,
    })),
    skills: sample.skills.map((s) => t(s, locale)),
    certifications: sample.certifications?.map((c) => ({
      name: t(c.name, locale),
      issuer: c.issuer,
      year: c.year,
    })),
    languages: sample.languages?.map((l) => ({ name: l.name, level: t(l.level, locale) })),
    referees: role === 'generic' ? referees.slice(0, 2) : referees,
  };

  if (role === 'teacher' || role === 'nurse' || role === 'driver') {
    data.registrationNumber = REGISTRATION[country]?.[role];
  }
  return data;
}

/** Sample for the Tanzania public-sector variant (photo, DOB, marital status). */
export function buildTzPublicSample(country: CvCountry, locale: CvLocale): CvData {
  const data = buildSampleData('generic', country, locale);
  const person = PEOPLE[country] ?? PEOPLE.intl;
  return {
    ...data,
    dateOfBirth: '14/03/1994',
    maritalStatus: t(MARITAL, locale),
    nationality: t(person.nationality, locale),
    referees: [
      ...(data.referees ?? []),
      {
        name: person.referee3,
        title: t({ en: 'Ward Executive Officer', sw: 'Afisa Mtendaji wa Kata', fr: 'Agent exécutif du quartier' }, locale),
        organization: t({ en: 'Local Government Office', sw: 'Ofisi ya Serikali ya Mtaa', fr: 'Bureau de l’administration locale' }, locale),
        phone: person.phone.replace(/\d{3}$/, '903'),
        email: 'referee3@example.com',
      },
    ],
  };
}