/**
 * Rule-based CV checker (no AI, no network, fully deterministic).
 *
 * `analyzeCv()` inspects plain text extracted from a CV (or pasted by the
 * user) and returns a 0–100 weighted score plus an array of localized checks.
 * All prose comes from `content/cv/checklist/{country}/{locale}.json`; only
 * neutral data (dates, e-mail addresses, spelling pairs, gap lengths) is
 * interpolated into the localized messages.
 */

import { COUNTRY_CONFIG } from '../cv/countries';
import type { CvConvention, CvCountry, CvLocale } from '../cv/countries';

export type CvCheckStatus = 'pass' | 'warn' | 'fail';

export interface CvCheckItem {
  id: string;
  label: string;
  status: CvCheckStatus;
  tip: string;
  weight: number;
  /** Neutral, language-independent evidence appended to the message. */
  detail?: string;
}

export interface CvCheckSummary {
  pass: number;
  warn: number;
  fail: number;
}

export interface CvCheckResult {
  score: number;
  wordCount: number;
  estimatedPages: number;
  checks: CvCheckItem[];
  summary: CvCheckSummary;
}

export interface CvCheckCopy {
  label: string;
  pass?: string;
  warn?: string;
  fail?: string;
  tip?: string;
}

export type CvSectionKey = 'summary' | 'experience' | 'education' | 'skills' | 'referees';

export type CvChecklistSectionKeywords =
  | string[]
  | Partial<Record<CvSectionKey, string[]>>;

export interface CvChecklistFaqItem {
  question?: string;
  answer?: string;
  q?: string;
  a?: string;
}

export interface CvChecklist {
  title: string;
  seoDescription: string;
  intro: string;
  instructions: string;
  howToSteps?: string[];
  checks: Record<string, CvCheckCopy>;
  sectionKeywords: CvChecklistSectionKeywords;
  faq?: CvChecklistFaqItem[];
  ui?: Record<string, string>;
  [key: string]: unknown;
}

export interface CvLocaleWordlist {
  commonWords?: string[];
  misspellings?: Record<string, string> | Array<{ wrong: string; right: string }>;
}

export interface AnalyzeCvInput {
  text: string;
  country: CvCountry;
  locale: CvLocale;
  checklist: CvChecklist;
  wordlist?: CvLocaleWordlist | null;
  /** Injectable clock for tests; defaults to `new Date()`. */
  now?: Date;
}

/* -------------------------------------------------------------------------- */
/* Text helpers                                                               */
/* -------------------------------------------------------------------------- */

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countWords(text: string): number {
  const matches = text.match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}

function containsAny(text: string, keywords: string[]): boolean {
  const norm = normalize(text);
  return keywords.some((keyword) => {
    const needle = normalize(keyword).trim();
    if (!needle) return false;
    if (needle.includes(' ')) return norm.includes(needle);
    return new RegExp(`(^|[^\\p{L}])${escapeRegExp(needle)}($|[^\\p{L}])`, 'u').test(norm);
  });
}

/* -------------------------------------------------------------------------- */
/* Months & date parsing                                                      */
/* -------------------------------------------------------------------------- */

const MONTHS: Record<string, number> = {
  jan: 1, january: 1, januari: 1, janv: 1, janvier: 1,
  feb: 2, february: 2, februari: 2, fev: 2, fevr: 2, fevrier: 2,
  mar: 3, march: 3, mac: 3, mars: 3,
  apr: 4, april: 4, aprili: 4, avr: 4, avril: 4,
  may: 5, mei: 5, mai: 5,
  jun: 6, june: 6, juni: 6, juin: 6,
  jul: 7, july: 7, julai: 7, juil: 7, juillet: 7,
  aug: 8, august: 8, agosti: 8, aout: 8,
  sep: 9, sept: 9, september: 9, septemba: 9, septembre: 9,
  oct: 10, october: 10, okt: 10, oktoba: 10, octobre: 10,
  nov: 11, november: 11, novemba: 11, novembre: 11,
  dec: 12, december: 12, des: 12, desemba: 12, decembre: 12,
};

const MONTH_WORD_RE =
  'jan(?:uary|uari|v(?:ier)?)?|f[ée]b(?:ruary|ruari|v(?:r)?(?:ier)?)?|fev(?:r(?:ier)?)?|mar(?:ch|s)?|mac|apr(?:il|ili)?|avr(?:il)?|may|mei|mai|jun(?:e|i)?|juin|jul(?:y|ai|let)?|juil(?:let)?|aug(?:ust)?|agosti|ao[ûu]t|sept?(?:ember|emba|embre)?|oct(?:ober|oba|obre)?|okt(?:oba)?|nov(?:ember|emba|embre)?|d[ée]c(?:ember|emba|embre)?|des(?:emba)?';

function parseMonth(word: string | undefined): number | undefined {
  if (!word) return undefined;
  const key = normalize(word).replace(/\./g, '').trim();
  if (MONTHS[key]) return MONTHS[key];
  const prefix = key.slice(0, 4);
  if (prefix === 'juin') return 6;
  if (prefix === 'juil') return 7;
  const three = key.slice(0, 3);
  if (three === 'jui') return key.includes('l') ? 7 : 6;
  return MONTHS[three];
}

interface ParsedDate {
  year: number;
  month?: number;
  day?: number;
  /** Raw match used for reporting. */
  raw: string;
  kind: 'iso' | 'dmy' | 'mdy' | 'monthYear' | 'monthDayYear' | 'numericMonthYear';
}

const ISO_RE = /\b((?:19|20)\d{2})[-/.](\d{1,2})(?:[-/.](\d{1,2}))?\b/g;
const NUMERIC_DMY_RE = /\b(\d{1,2})[/.\-](\d{1,2})[/.\-]((?:19|20)\d{2})\b/g;
const MONTH_YEAR_RE = new RegExp(
  `\\b(${MONTH_WORD_RE})\\.?\\s*,?\\s*((?:19|20)\\d{2})\\b|\\b((?:19|20)\\d{2})\\s+(${MONTH_WORD_RE})\\b`,
  'gi',
);
const MONTH_DAY_YEAR_RE = new RegExp(
  `\\b(${MONTH_WORD_RE})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?,?\\s+((?:19|20)\\d{2})\\b`,
  'gi',
);
const NUMERIC_MONTH_YEAR_RE = /\b(\d{1,2})\/((?:19|20)\d{2})\b/g;

function collectDates(text: string): ParsedDate[] {
  const found: ParsedDate[] = [];
  const seen = new Set<string>();
  const push = (date: ParsedDate) => {
    const key = `${date.kind}:${date.raw.toLowerCase()}`;
    if (seen.has(key)) return;
    seen.add(key);
    found.push(date);
  };

  let m: RegExpExecArray | null;
  ISO_RE.lastIndex = 0;
  while ((m = ISO_RE.exec(text))) {
    push({
      year: Number(m[1]),
      month: Number(m[2]),
      day: m[3] ? Number(m[3]) : undefined,
      raw: m[0],
      kind: 'iso',
    });
  }

  NUMERIC_DMY_RE.lastIndex = 0;
  while ((m = NUMERIC_DMY_RE.exec(text))) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a >= 1 && a <= 31 && b >= 1 && b <= 31) {
      push({
        year: Number(m[3]),
        month: a,
        day: b,
        raw: m[0],
        kind: a > 12 ? 'dmy' : b > 12 ? 'mdy' : 'dmy',
      });
      // `kind` is refined below using unambiguous samples.
    }
  }

  MONTH_DAY_YEAR_RE.lastIndex = 0;
  while ((m = MONTH_DAY_YEAR_RE.exec(text))) {
    const month = parseMonth(m[1]);
    if (month) {
      push({
        year: Number(m[3]),
        month,
        day: Number(m[2]),
        raw: m[0],
        kind: 'monthDayYear',
      });
    }
  }

  MONTH_YEAR_RE.lastIndex = 0;
  while ((m = MONTH_YEAR_RE.exec(text))) {
    const month = parseMonth(m[1] ?? m[4]);
    const year = Number(m[2] ?? m[3]);
    if (month && year) {
      push({ year, month, raw: m[0], kind: 'monthYear' });
    }
  }

  NUMERIC_MONTH_YEAR_RE.lastIndex = 0;
  while ((m = NUMERIC_MONTH_YEAR_RE.exec(text))) {
    const month = Number(m[1]);
    if (month >= 1 && month <= 12) {
      push({ year: Number(m[2]), month, raw: m[0], kind: 'numericMonthYear' });
    }
  }

  return found;
}

function ambiguousNumericKind(text: string): 'dmy' | 'mdy' | 'mixed' | 'none' {
  let dmy = 0;
  let mdy = 0;
  NUMERIC_DMY_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = NUMERIC_DMY_RE.exec(text))) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    if (a > 12 && b <= 12) dmy++;
    else if (b > 12 && a <= 12) mdy++;
  }
  if (dmy > 0 && mdy > 0) return 'mixed';
  if (dmy > 0) return 'dmy';
  if (mdy > 0) return 'mdy';
  return 'none';
}

function isFuture(date: ParsedDate, now: Date): boolean {
  if (date.month == null) return date.year > now.getFullYear() + 1;
  const candidate = new Date(Date.UTC(date.year, (date.month ?? 1) - 1, date.day ?? 1));
  const limit = new Date(now.getTime());
  limit.setUTCMonth(limit.getUTCMonth() + 1);
  return candidate.getTime() > limit.getTime();
}

/* -------------------------------------------------------------------------- */
/* Date ranges & work gaps                                                    */
/* -------------------------------------------------------------------------- */

interface DateRange {
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
  openEnded: boolean;
  raw: string;
}

const PRESENT_WORDS =
  "present|current|currently|now|today|date|to date|sasa|hivi sasa|hadhari|hivi majuzi|présent|presente|aujourd'hui|aujourd’hui|actuel|actuellement";

function parseRanges(text: string): DateRange[] {
  const ranges: DateRange[] = [];
  const seen = new Set<string>();
  const add = (range: DateRange) => {
    if (range.startYear < 1960 || range.startYear > 2100) return;
    if (!range.openEnded) {
      if (range.endYear < range.startYear) return;
      if (range.endYear === range.startYear && range.endMonth < range.startMonth) return;
    }
    const key = `${range.startYear}-${range.startMonth}-${range.openEnded ? 'open' : `${range.endYear}-${range.endMonth}`}`;
    if (seen.has(key)) return;
    seen.add(key);
    ranges.push(range);
  };
  const sep = '(?:-|–|—|\\bto\\b|\\bhadi\\b|à|\\bau\\b)';
  const present = `\\b(?:${PRESENT_WORDS})\\b`;

  // Named-month or year-only ranges: "Jan 2020 - Dec 2022", "2019 to present".
  // Avoid matching the year inside numeric dates such as "03/2024".
  const namedRangeRe = new RegExp(
    `(?:\\b(${MONTH_WORD_RE})\\.?\\s+)?(?<![\\/\\d])\\b((?:19|20)\\d{2})\\b\\s*${sep}\\s*(?:(?:\\b(${MONTH_WORD_RE})\\.?\\s+)?(?<![\\/\\d])\\b((?:19|20)\\d{2})\\b|${present})`,
    'gi',
  );
  let m: RegExpExecArray | null;
  while ((m = namedRangeRe.exec(text))) {
    const startMonth = parseMonth(m[1]) ?? 1;
    const startYear = Number(m[2]);
    if (m[4]) {
      add({
        startYear,
        startMonth,
        endYear: Number(m[4]),
        endMonth: parseMonth(m[3]) ?? 12,
        openEnded: false,
        raw: m[0],
      });
    } else {
      add({ startYear, startMonth, endYear: startYear, endMonth: startMonth, openEnded: true, raw: m[0] });
    }
  }

  // Numeric month/year ranges: "01/2020 - 12/2022", "03/2024 - present".
  const monthYearRangeRe = new RegExp(
    `\\b(\\d{1,2})/((?:19|20)\\d{2})\\b\\s*${sep}\\s*(?:(\\d{1,2})/((?:19|20)\\d{2})\\b|${present})`,
    'gi',
  );
  while ((m = monthYearRangeRe.exec(text))) {
    const startMonth = Number(m[1]);
    const startYear = Number(m[2]);
    if (startMonth < 1 || startMonth > 12) continue;
    if (m[3] && m[4]) {
      const endMonth = Number(m[3]);
      if (endMonth < 1 || endMonth > 12) continue;
      add({
        startYear,
        startMonth,
        endYear: Number(m[4]),
        endMonth,
        openEnded: false,
        raw: m[0],
      });
    } else {
      add({ startYear, startMonth, endYear: startYear, endMonth: startMonth, openEnded: true, raw: m[0] });
    }
  }

  // Full numeric date ranges: "01/03/2020 - 12/06/2022".
  const dmyRangeRe = new RegExp(
    `\\b(\\d{1,2})/(\\d{1,2})/((?:19|20)\\d{2})\\b\\s*${sep}\\s*(?:(\\d{1,2})/(\\d{1,2})/((?:19|20)\\d{2})\\b|${present})`,
    'gi',
  );
  while ((m = dmyRangeRe.exec(text))) {
    const startMonth = Number(m[2]);
    const startYear = Number(m[3]);
    if (startMonth < 1 || startMonth > 12) continue;
    if (m[4] && m[5] && m[6]) {
      const endMonth = Number(m[5]);
      if (endMonth < 1 || endMonth > 12) continue;
      add({
        startYear,
        startMonth,
        endYear: Number(m[6]),
        endMonth,
        openEnded: false,
        raw: m[0],
      });
    } else {
      add({ startYear, startMonth, endYear: startYear, endMonth: startMonth, openEnded: true, raw: m[0] });
    }
  }

  // ISO date ranges: "2019-01-15 to 2027-05-01".
  const isoRangeRe = new RegExp(
    `\\b((?:19|20)\\d{2})[-/.](\\d{1,2})[-/.](\\d{1,2})\\b\\s*${sep}\\s*(?:((?:19|20)\\d{2})[-/.](\\d{1,2})[-/.](\\d{1,2})|${present})`,
    'gi',
  );
  while ((m = isoRangeRe.exec(text))) {
    const startYear = Number(m[1]);
    const startMonth = Number(m[2]);
    if (startMonth < 1 || startMonth > 12) continue;
    if (m[4] && m[5]) {
      const endMonth = Number(m[5]);
      if (endMonth < 1 || endMonth > 12) continue;
      add({
        startYear,
        startMonth,
        endYear: Number(m[4]),
        endMonth,
        openEnded: false,
        raw: m[0],
      });
    } else {
      add({ startYear, startMonth, endYear: startYear, endMonth: startMonth, openEnded: true, raw: m[0] });
    }
  }

  return ranges;
}

function findLargeGaps(ranges: DateRange[]): Array<{ months: number; from: string; to: string }> {
  const sorted = ranges
    .slice()
    .sort((a, b) => a.startYear * 12 + a.startMonth - (b.startYear * 12 + b.startMonth));
  if (sorted.length < 2) return [];

  // Merge overlapping or contiguous ranges so only real gaps remain. An
  // open-ended range ("present") covers everything after its start.
  const merged: DateRange[] = [];
  for (const range of sorted) {
    const last = merged[merged.length - 1];
    if (!last) {
      merged.push({ ...range });
      continue;
    }
    if (last.openEnded) continue;
    const lastEnd = last.endYear * 12 + last.endMonth;
    const start = range.startYear * 12 + range.startMonth;
    if (start <= lastEnd + 1) {
      if (range.openEnded) {
        last.openEnded = true;
      } else {
        const rangeEnd = range.endYear * 12 + range.endMonth;
        if (rangeEnd > lastEnd) {
          last.endYear = range.endYear;
          last.endMonth = range.endMonth;
        }
      }
    } else {
      merged.push({ ...range });
    }
  }

  const gaps: Array<{ months: number; from: string; to: string }> = [];
  for (let i = 1; i < merged.length; i++) {
    const prev = merged[i - 1];
    const next = merged[i];
    const prevEnd = prev.endYear * 12 + prev.endMonth;
    const nextStart = next.startYear * 12 + next.startMonth;
    const months = nextStart - prevEnd - 1;
    if (months > 12) {
      const from = `${String(prev.endMonth).padStart(2, '0')}/${prev.endYear}`;
      const to = `${String(next.startMonth).padStart(2, '0')}/${next.startYear}`;
      gaps.push({ months, from, to });
    }
  }
  return gaps;
}

/* -------------------------------------------------------------------------- */
/* Action verbs                                                               */
/* -------------------------------------------------------------------------- */

const EN_ACTION_VERBS = [
  'managed', 'led', 'developed', 'built', 'created', 'designed', 'implemented', 'improved',
  'increased', 'reduced', 'organized', 'organised', 'coordinated', 'supervised', 'taught',
  'trained', 'delivered', 'achieved', 'prepared', 'maintained', 'analyzed', 'analysed',
  'planned', 'executed', 'launched', 'drove', 'supported', 'handled', 'conducted', 'wrote',
  'edited', 'negotiated', 'mentored', 'advised', 'performed', 'ensured', 'established',
  'generated', 'resolved', 'streamlined', 'collaborated', 'facilitated', 'researched',
  'monitored', 'evaluated', 'administered', 'compiled', 'processed', 'sold', 'marketed',
  'recruited', 'audited', 'budgeted', 'assisted', 'directed', 'initiated', 'introduced',
  'improved', 'installed', 'repaired', 'served', 'processed', 'collected', 'inspected',
  'recorded', 'reported', 'translated', 'counselled', 'counseled', 'tutored', 'lectured',
  'presented', 'promoted', 'secured', 'raised', 'saved', 'cut', 'grew', 'won', 'ran',
  'spearheaded', 'orchestrated', 'piloted', 'reorganized', 'reorganised', 'upgraded',
  'standardized', 'standardised', 'automated', 'optimized', 'optimised', 'accelerated',
  'troubleshot', 'engineered', 'programmed', 'tested', 'deployed', 'integrated',
];

const SW_ACTION_VERBS = [
  'kusimamia', 'kufundisha', 'kuandaa', 'kuratibu', 'kutekeleza', 'kuboresha', 'kuongeza',
  'kupunguza', 'kufanya', 'kutoa', 'kusaidia', 'kujenga', 'kuunda', 'kupanga', 'kuchambua',
  'kuongoza', 'kutunza', 'kuhakikisha', 'kuwasilisha', 'kushirikiana', 'kufuatilia',
  'kutayarisha', 'kusoma', 'kuandika', 'kuhariri', 'kuendeleza', 'kuanzisha', 'kubuni',
  'kutengeneza', 'kukagua', 'kupima', 'kufundisha', 'kushauri', 'kuhudumia', 'kuhamasisha',
  'kuajiri', 'kuuza', 'kununua', 'kupanga', 'kuweka', 'kurekebisha', 'kutafsiri',
  'kusimamia', 'kudhibiti', 'kuhesabu', 'kuripoti', 'kushirikiana', 'kuhudhuria',
];

const FR_ACTION_VERBS = [
  'géré', 'gerer', 'dirigé', 'diriger', 'développé', 'developpe', 'développer', 'créé',
  'cree', 'créer', 'conçu', 'concu', 'concevoir', 'mis', 'amélioré', 'ameliore', 'augmenté',
  'augmente', 'réduit', 'reduit', 'organisé', 'organise', 'coordonné', 'coordonne',
  'supervisé', 'supervise', 'enseigné', 'enseigne', 'formé', 'forme', 'assuré', 'assure',
  'préparé', 'prepare', 'maintenu', 'analysé', 'analyse', 'planifié', 'planifie', 'exécuté',
  'execute', 'lancé', 'lance', 'soutenu', 'négocié', 'negocie', 'conseillé', 'conseille',
  'effectué', 'effectue', 'établi', 'etabli', 'généré', 'genere', 'résolu', 'resolu',
  'collaboré', 'collabore', 'encadré', 'encadre', 'animé', 'anime', 'rédigé', 'redige',
  'contrôlé', 'controle', 'évalué', 'evalue', 'administré', 'administre', 'réalisé',
  'realise', 'piloté', 'pilote', 'suivi', 'accompagné', 'accompagne', 'développé',
  'assuré', 'créé', 'géré', 'dirigé', 'traduit', 'vendu', 'acheté', 'recruté', 'formé',
];

const ACTION_VERB_SETS: Record<CvLocale, Set<string>> = {
  en: new Set(EN_ACTION_VERBS),
  sw: new Set(SW_ACTION_VERBS),
  fr: new Set(FR_ACTION_VERBS.map((v) => normalize(v))),
};

function startsWithActionVerb(line: string, locale: CvLocale): boolean {
  const cleaned = line
    .replace(/^\s*(?:[-•*▪◦–—]|\d+[.)])\s+/, '')
    .trim();
  if (!cleaned) return false;
  const words = cleaned.split(/\s+/);
  const first = normalize(words[0]).replace(/[^a-zà-ÿ'-]/g, '');
  if (!first) return false;
  const set = ACTION_VERB_SETS[locale] ?? ACTION_VERB_SETS.en;
  if (set.has(first)) return true;
  if (locale === 'fr') {
    // French CVs often use participles or infinitives ("Gestion de...", "Géré...").
    const stems = ['ger', 'dirig', 'developp', 'cre', 'con', 'coordon', 'supervis', 'enseign',
      'form', 'assur', 'prepar', 'maint', 'analys', 'planifi', 'execut', 'lanc', 'souten',
      'negoci', 'conseill', 'effectu', 'etabl', 'gener', 'resol', 'collabor', 'encadr',
      'anim', 'redig', 'control', 'evalu', 'administr', 'realis', 'pilot', 'accompagn'];
    return stems.some((stem) => first.startsWith(stem));
  }
  if (locale === 'sw') {
    if (first.startsWith('ku') && first.length > 4) {
      const stem = first.slice(2);
      return SW_ACTION_VERBS.some((verb) => verb.startsWith('ku') && verb.slice(2) === stem);
    }
  }
  return false;
}

/* -------------------------------------------------------------------------- */
/* Section detection                                                          */
/* -------------------------------------------------------------------------- */

const DEFAULT_SECTION_KEYWORDS: Record<CvSectionKey, Record<CvLocale, string[]>> = {
  summary: {
    en: ['professional summary', 'career summary', 'summary', 'profile', 'personal profile', 'career objective', 'objective', 'about me'],
    sw: ['muhtasari', 'wasifu', 'wasifu binafsi', 'malengo ya kazi', 'lengo la kazi', 'kujitambulisha', 'kuhusu mimi'],
    fr: ['profil', 'résumé', 'resume', 'objectif', 'objectif professionnel', 'à propos', 'présentation', 'profil professionnel'],
  },
  experience: {
    en: ['work experience', 'professional experience', 'employment history', 'employment', 'experience', 'work history', 'career history'],
    sw: ['uzoefu wa kazi', 'uzoefu', 'historia ya kazi', 'ajira', 'kazi niliyofanya', 'uzoefu wa ajira'],
    fr: ['expérience professionnelle', 'expériences professionnelles', 'expérience', 'expériences', 'parcours professionnel', 'emploi'],
  },
  education: {
    en: ['education', 'academic background', 'academic qualifications', 'qualifications', 'educational background', 'education and training'],
    sw: ['elimu', 'elimu na mafunzo', 'taaluma', 'masomo', 'sifa za kitaaluma', 'elimu ya juu'],
    fr: ['éducation', 'education', 'formation', 'formations', 'parcours scolaire', 'diplômes', 'études'],
  },
  skills: {
    en: ['skills', 'core skills', 'key skills', 'technical skills', 'competencies', 'competences', 'areas of expertise'],
    sw: ['ujuzi', 'stadi', 'ujuzi wa kiufundi', 'ujuzi binafsi', 'kompetensi', 'uwezo'],
    fr: ['compétences', 'competences', 'savoir-faire', 'aptitudes', 'habiletés', 'expertises'],
  },
  referees: {
    en: ['referees', 'references', 'referees and references'],
    sw: ['marejeleo', 'watu wa marejeleo', 'wamarejeleo', 'waombaji wa marejeleo'],
    fr: ['références', 'references', 'personnes de référence'],
  },
};

function sectionKeywordsFor(
  checklist: CvChecklist,
  section: CvSectionKey,
  locale: CvLocale,
): string[] {
  const source = checklist.sectionKeywords;
  if (Array.isArray(source)) {
    return [...DEFAULT_SECTION_KEYWORDS[section][locale], ...source];
  }
  const override = source?.[section];
  if (override && override.length > 0) return override;
  return DEFAULT_SECTION_KEYWORDS[section][locale];
}

function detectSections(text: string, lines: string[], keywords: string[]): boolean {
  // Check heading-like lines first, then the whole text for multi-word keys.
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const wordCount = trimmed.split(/\s+/).length;
    if (wordCount <= 8 && containsAny(trimmed, keywords)) return true;
  }
  return containsAny(text, keywords);
}

/* -------------------------------------------------------------------------- */
/* Spelling                                                                   */
/* -------------------------------------------------------------------------- */

function normalizeWordlist(
  wordlist: CvLocaleWordlist | null | undefined,
): Map<string, string> {
  const map = new Map<string, string>();
  if (!wordlist?.misspellings) return map;
  if (Array.isArray(wordlist.misspellings)) {
    for (const entry of wordlist.misspellings) {
      if (entry?.wrong && entry?.right) map.set(normalize(entry.wrong), entry.right);
    }
    return map;
  }
  for (const [wrong, right] of Object.entries(wordlist.misspellings)) {
    if (wrong && typeof right === 'string' && right) map.set(normalize(wrong), right);
  }
  return map;
}

function findMisspellings(text: string, map: Map<string, string>) {
  if (map.size === 0) return [] as Array<{ wrong: string; right: string; count: number }>;
  const tokens = text.match(/[\p{L}]+(?:['’-][\p{L}]+)*/gu) ?? [];
  const counts = new Map<string, { wrong: string; right: string; count: number }>();
  for (const token of tokens) {
    const norm = normalize(token);
    const right = map.get(norm);
    if (!right) continue;
    const existing = counts.get(norm);
    if (existing) existing.count += 1;
    else counts.set(norm, { wrong: token, right, count: 1 });
  }
  return Array.from(counts.values()).sort((a, b) => b.count - a.count);
}

/* -------------------------------------------------------------------------- */
/* Main analyzer                                                              */
/* -------------------------------------------------------------------------- */

const CHECK_IDS: Record<string, { label: string; weight: number }> = {
  length: { label: 'CV length', weight: 12 },
  contact_email: { label: 'Email address', weight: 8 },
  contact_phone: { label: 'Phone number', weight: 8 },
  contact_location: { label: 'Location', weight: 5 },
  section_summary: { label: 'Summary / profile', weight: 6 },
  section_experience: { label: 'Work experience', weight: 8 },
  section_education: { label: 'Education', weight: 7 },
  section_skills: { label: 'Skills', weight: 6 },
  dates_format: { label: 'Date format', weight: 6 },
  dates_future: { label: 'Future dates', weight: 5 },
  work_gaps: { label: 'Work gaps', weight: 6 },
  spelling: { label: 'Spelling', weight: 6 },
  action_verbs: { label: 'Action verbs', weight: 5 },
  photo: { label: 'Photo', weight: 4 },
  dob: { label: 'Date of birth', weight: 3 },
  marital_status: { label: 'Marital status', weight: 2 },
  referees: { label: 'Referees', weight: 3 },
  registration: { label: 'Professional registration', weight: 5 },
};

const FALLBACK_COPY: Record<string, CvCheckCopy> = {
  length: {
    label: 'CV length',
    pass: 'Your CV length is in a good range.',
    warn: 'Your CV length may be too short or too long for local expectations.',
    fail: 'Your CV is far too short or far too long.',
    tip: 'Aim for 1–2 pages (about 400–900 words).',
  },
  contact_email: {
    label: 'Email address',
    pass: 'A valid email address was found.',
    warn: 'Check that your email address is easy to find and spell.',
    fail: 'No valid email address was found.',
    tip: 'Add a professional email address such as name@example.com.',
  },
  contact_phone: {
    label: 'Phone number',
    pass: 'A phone number was found.',
    warn: 'Check your phone number format.',
    fail: 'No phone number was found.',
    tip: 'Add a reachable phone number with the country code.',
  },
  contact_location: {
    label: 'Location',
    pass: 'A location was found.',
    warn: 'Your location is hard to find.',
    fail: 'No location was found.',
    tip: 'Add your city and country near your name and contacts.',
  },
  section_summary: {
    label: 'Summary / profile',
    pass: 'A summary or profile section was found.',
    warn: 'No clear summary or profile was found.',
    tip: 'Add a short profile of 2–4 lines matching the job.',
  },
  section_experience: {
    label: 'Work experience',
    pass: 'A work experience section was found.',
    warn: 'No clear work experience section was found.',
    tip: 'Add an experience section with job titles, employers and dates.',
  },
  section_education: {
    label: 'Education',
    pass: 'An education section was found.',
    warn: 'No clear education section was found.',
    tip: 'Add your qualifications, institutions and years.',
  },
  section_skills: {
    label: 'Skills',
    pass: 'A skills section was found.',
    warn: 'No clear skills section was found.',
    tip: 'Add a skills section with role-relevant tools and abilities.',
  },
  dates_format: {
    label: 'Date format',
    pass: 'Your dates match the expected local format.',
    warn: 'Your dates do not match the expected local format or are missing.',
    tip: 'Use the country date format consistently, e.g. DD/MM/YYYY.',
  },
  dates_future: {
    label: 'Future dates',
    pass: 'No future dates were found.',
    warn: 'A date in the future was found.',
    tip: 'Check dates carefully; only expected graduation dates should be in the future.',
  },
  work_gaps: {
    label: 'Work gaps',
    pass: 'No long gaps were found between date ranges.',
    warn: 'There is a gap longer than 12 months between two date ranges.',
    tip: 'Explain long gaps briefly with study, training, caregiving or job search.',
  },
  spelling: {
    label: 'Spelling',
    pass: 'No common misspellings were found.',
    warn: 'Common spelling mistakes were found.',
    tip: 'Correct the highlighted words before sending your CV.',
  },
  action_verbs: {
    label: 'Action verbs',
    pass: 'Your bullet points start with strong action verbs.',
    warn: 'Your bullet points could be stronger.',
    tip: 'Start each bullet with an action verb (managed, taught, built).',
  },
  photo: {
    label: 'Photo',
    pass: 'Photo convention respected.',
    warn: 'Photo convention may not match local expectations.',
    tip: 'Follow the advert and local CV norms for photos.',
  },
  dob: {
    label: 'Date of birth',
    pass: 'Date of birth convention respected.',
    warn: 'Date of birth convention may not match local expectations.',
    tip: 'Follow local norms: include or omit your date of birth accordingly.',
  },
  marital_status: {
    label: 'Marital status',
    pass: 'Marital status convention respected.',
    warn: 'Marital status convention may not match local expectations.',
    tip: 'Follow local norms for whether to include marital status.',
  },
  referees: {
    label: 'Referees',
    pass: 'Referees convention respected.',
    warn: 'Referees section does not match local expectations.',
    tip: 'Follow local norms: list referees or write “references available on request”.',
  },
  registration: {
    label: 'Professional registration',
    pass: 'Professional registration details were found.',
    warn: 'A required professional registration detail was not found.',
    tip: 'Add your registration or service number where the role or country expects it.',
  },
};

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE =
  /(?:\+\d{1,3}[\s\-().]*\d[\d\s\-().]{6,14}\d|\b0\d{2,4}[\s\-().]*\d{3,4}[\s\-().]*\d{3,4}\b)/;
const LOCATION_LABEL_RE =
  /\b(address\s*[:\-]|physical address|postal address|location|based in|residing in|residence|mahali|anwani|adresse|localisation|habite\s+[àa]|domicili[ée]\s+[àa])\b/i;
const LOCATION_PLACE_RE =
  /\b(Tanzania|Kenya|Uganda|Rwanda|Nigeria|South Africa|Dar es Salaam|Arusha|Mwanza|Dodoma|Nairobi|Mombasa|Kisumu|Kampala|Gulu|Kigali|Huye|Lagos|Abuja|Port Harcourt|Kano|Johannesburg|Cape Town|Durban|Pretoria|Pretoria|United Kingdom|United States|Canada|Australia|Germany|Dubai|UAE)\b/i;

const PHOTO_RE =
  /\b(photo|photograph|passport\s+photo|passport-size\s+photo|picha|picha\s+ya\s+pasipoti|photo\s+d['’]identit[ée]|photo\s+professionnelle|photographie)\b/i;
const DOB_RE =
  /\b(date\s+of\s+birth|d\.?\s*o\.?\s*b\.?|birth\s+date|tarehe\s+ya\s+kuzaliwa|kuzaliwa|date\s+de\s+naissance|n[ée]e?\s+le|born\s+on|born\s+in)\b/i;
const MARITAL_RE =
  /\b(marital\s+status|hali\s+ya\s+ndoa|situation\s+familiale|[ée]tat\s+civil|mari[ée]e?|single|married|divorced|widowed|ameshaoa|ameolewa|sijaoa|sijaolewa|c[ée]libataire|mari[ée])\b/i;
const REFEREE_RE =
  /\b(referees?|references?|marejeleo|marejeo|waombaji\s+wa\s+marejeleo|personnes?\s+de\s+r[ée]f[ée]rence|r[ée]f[ée]rences?)\b/i;

function statusForExpected(present: boolean): CvCheckStatus {
  return present ? 'pass' : 'warn';
}

function statusForDiscouraged(present: boolean): CvCheckStatus {
  return present ? 'warn' : 'pass';
}

export function analyzeCv(input: AnalyzeCvInput): CvCheckResult {
  const country = input.country;
  const locale = input.locale;
  const checklist = input.checklist;
  const text = (input.text || '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n').map((l) => l.trim());
  const words = countWords(text);
  const estimatedPages = Math.max(1, Math.ceil(words / 450));
  const now = input.now ?? new Date();
  const config = COUNTRY_CONFIG[country];
  const cv = config.cv;

  const checks: CvCheckItem[] = [];

  const add = (id: keyof typeof CHECK_IDS, status: CvCheckStatus, detail?: string) => {
    const meta = CHECK_IDS[id];
    const copy = checklist.checks?.[id] ?? FALLBACK_COPY[id] ?? { label: meta.label };
    const fallback = FALLBACK_COPY[id] ?? { label: meta.label };
    const label = copy.label || fallback.label;
    const statusText = copy[status];
    let tip = statusText || copy.tip || fallback[status] || fallback.tip || '';
    if (detail) tip = tip ? `${tip} (${detail})` : detail;
    checks.push({
      id,
      label,
      status,
      tip,
      weight: meta.weight,
      ...(detail ? { detail } : {}),
    });
  };

  /* ---- Length ---- */
  const lengthPages = cv.lengthPages;
  const maxWords = Math.max(600, lengthPages.max * 450);
  if (words < 100) add('length', 'fail', `${words}`);
  else if (words < 180) add('length', 'warn', `${words}`);
  else if (words > maxWords * 1.6) add('length', 'fail', `${words}`);
  else if (words > maxWords) add('length', 'warn', `${words}`);
  else add('length', 'pass', `${words} · ${estimatedPages}`);

  /* ---- Contact ---- */
  const emailMatch = text.match(EMAIL_RE);
  if (emailMatch) add('contact_email', 'pass', emailMatch[0]);
  else if (/@/.test(text)) add('contact_email', 'warn');
  else add('contact_email', 'fail');

  const phoneMatch = text.match(PHONE_RE);
  if (phoneMatch) add('contact_phone', 'pass', phoneMatch[0].trim());
  else if (/\b(phone|tel|telephone|mobile|simu|t[ée]l[ée]phone)\b/i.test(text)) {
    add('contact_phone', 'warn');
  } else add('contact_phone', 'fail');

  const headerText = lines.slice(0, 20).join('\n');
  const hasLocation =
    LOCATION_LABEL_RE.test(text) ||
    LOCATION_PLACE_RE.test(headerText) ||
    /\b[A-Z][a-zà-ÿ]+,\s*[A-Z][a-zà-ÿ]+/.test(headerText);
  add('contact_location', statusForExpected(hasLocation));

  /* ---- Sections ---- */
  const sectionStatus = (section: CvSectionKey): CvCheckStatus => {
    const keywords = sectionKeywordsFor(checklist, section, locale);
    return detectSections(text, lines, keywords) ? 'pass' : 'warn';
  };
  add('section_summary', sectionStatus('summary'));
  add('section_experience', sectionStatus('experience'));
  add('section_education', sectionStatus('education'));
  add('section_skills', sectionStatus('skills'));

  /* ---- Dates ---- */
  const dates = collectDates(text);
  const expectedFormat = (config.dateFormat || '').toUpperCase();
  const numericKind = ambiguousNumericKind(text);
  const isoCount = dates.filter((d) => d.kind === 'iso').length;
  const dmyCount = dates.filter((d) => d.kind === 'dmy').length;
  const monthYearCount = dates.filter(
    (d) => d.kind === 'monthYear' || d.kind === 'monthDayYear',
  ).length;
  const numericMonthYearCount = dates.filter((d) => d.kind === 'numericMonthYear').length;
  const expectsDmy = expectedFormat.includes('DD/MM') || expectedFormat.includes('DD-MM');
  const expectsIso = expectedFormat.includes('YYYY-MM-DD') || expectedFormat.includes('YYYY/MM/DD');
  const expectsMonthName = expectedFormat.includes('MONTH');

  if (dates.length === 0) {
    add('dates_format', 'warn');
  } else {
    let formatOk = true;
    if (expectsIso && !expectsDmy) {
      // South Africa accepts ISO or DD/MM; flag only if neither appears.
      if (isoCount === 0 && dmyCount === 0) formatOk = false;
    } else if (expectsIso && expectsDmy) {
      if (isoCount === 0 && dmyCount === 0 && numericKind === 'none') formatOk = false;
    } else if (expectsMonthName && !expectsDmy && !expectsIso) {
      // International: month-name dates are preferred, numeric-only is a warning.
      if (monthYearCount === 0 && (isoCount > 0 || dmyCount > 0 || numericMonthYearCount > 0)) {
        formatOk = false;
      }
    } else if (expectsDmy) {
      const numericTokens = isoCount + dmyCount + numericMonthYearCount;
      if (numericTokens > 0) {
        if (numericKind === 'mdy' || numericKind === 'mixed') formatOk = false;
        if (isoCount > 0 && dmyCount === 0 && numericKind === 'none') formatOk = false;
        if (isoCount > 0 && dmyCount > 0) formatOk = false;
      }
    }
    add('dates_format', formatOk ? 'pass' : 'warn', config.dateFormat);
  }

  const future = dates.filter((d) => isFuture(d, now));
  if (future.length > 0) {
    const sample = future.slice(0, 3).map((d) => d.raw).join(', ');
    add('dates_future', 'warn', sample);
  } else {
    add('dates_future', 'pass');
  }

  /* ---- Work gaps ---- */
  const ranges = parseRanges(text);
  const gaps = findLargeGaps(ranges);
  if (gaps.length > 0) {
    const sample = gaps
      .slice(0, 2)
      .map((g) => `${g.from}–${g.to}: ${g.months}m`)
      .join('; ');
    add('work_gaps', 'warn', sample);
  } else {
    add('work_gaps', 'pass');
  }

  /* ---- Spelling ---- */
  const misspellMap = normalizeWordlist(input.wordlist);
  const misspellings = findMisspellings(text, misspellMap);
  if (misspellings.length > 0) {
    const sample = misspellings
      .slice(0, 4)
      .map((m) => `${m.wrong} → ${m.right}`)
      .join(', ');
    add('spelling', 'warn', sample);
  } else {
    add('spelling', 'pass');
  }

  /* ---- Action verbs ---- */
  const bulletLines = lines.filter((line) =>
    /^(?:[-•*▪◦–—]|\d+[.)])\s+\S/.test(line),
  );
  if (bulletLines.length === 0) {
    add('action_verbs', 'warn');
  } else {
    const strong = bulletLines.filter((line) => startsWithActionVerb(line, locale)).length;
    const ratio = strong / bulletLines.length;
    if (ratio >= 0.4) add('action_verbs', 'pass', `${strong}/${bulletLines.length}`);
    else add('action_verbs', 'warn', `${strong}/${bulletLines.length}`);
  }

  /* ---- Country-specific conventions ---- */
  const photoConvention: CvConvention = cv.photo;
  const hasPhotoMention = PHOTO_RE.test(text);
  if (photoConvention === 'expected') add('photo', statusForExpected(hasPhotoMention));
  else if (photoConvention === 'discouraged') add('photo', statusForDiscouraged(hasPhotoMention));
  else add('photo', 'pass');

  const dobConvention: CvConvention = cv.dob;
  const hasDob = DOB_RE.test(text);
  if (dobConvention === 'expected') add('dob', statusForExpected(hasDob));
  else if (dobConvention === 'discouraged') add('dob', statusForDiscouraged(hasDob));
  else add('dob', 'pass');

  const maritalConvention: CvConvention = cv.maritalStatus;
  const hasMarital = MARITAL_RE.test(text);
  if (maritalConvention === 'expected') add('marital_status', statusForExpected(hasMarital));
  else if (maritalConvention === 'discouraged') {
    add('marital_status', statusForDiscouraged(hasMarital));
  } else add('marital_status', 'pass');

  const refereesConvention: CvConvention = cv.referees;
  const hasReferees = REFEREE_RE.test(text);
  if (refereesConvention === 'expected') add('referees', statusForExpected(hasReferees));
  else if (refereesConvention === 'discouraged') {
    add('referees', statusForDiscouraged(hasReferees));
  } else {
    // Optional: still pass, but a listed section is fine too.
    add('referees', 'pass');
  }

  if (country === 'ke') {
    const teacherContext =
      /\b(teacher|teaching|mwalimu|kufundisha|educator|tutor|lecturer|tutorial)\b/i.test(text);
    if (teacherContext) {
      const hasTsc = /\btsc\b/i.test(text) || /\bTSC\s*(?:No\.?|Number|#|:)?\s*[A-Z]?\d{4,}\b/i.test(text);
      if (hasTsc) add('registration', 'pass');
      else add('registration', 'warn');
    }
  } else if (country === 'ng') {
    const hasNysc = /\b(nysc|national youth service(?: corps)?|youth service corps)\b/i.test(text);
    if (hasNysc) add('registration', 'pass');
    else add('registration', 'warn');
  } else if (country === 'tz') {
    // TSC/teaching registration is also requested on some Tanzanian teaching posts.
    const teacherContext = /\b(teacher|teaching|mwalimu|kufundisha|educator|tutor|lecturer)\b/i.test(text);
    if (teacherContext) {
      const hasRegistration =
        /\btsc\b/i.test(text) ||
        /\b(registration|reg\.?\s*no|licen[cs]e\s*(?:no|number)?|namba\s+ya\s+usajili|usajili)\b/i.test(text);
      if (hasRegistration) add('registration', 'pass');
      else add('registration', 'warn');
    }
  }

  /* ---- Score ---- */
  const statusValue: Record<CvCheckStatus, number> = { pass: 1, warn: 0.5, fail: 0 };
  const totalWeight = checks.reduce((sum, c) => sum + c.weight, 0);
  const earned = checks.reduce((sum, c) => sum + c.weight * statusValue[c.status], 0);
  const score = totalWeight > 0 ? Math.round((earned / totalWeight) * 100) : 0;

  const summary: CvCheckSummary = {
    pass: checks.filter((c) => c.status === 'pass').length,
    warn: checks.filter((c) => c.status === 'warn').length,
    fail: checks.filter((c) => c.status === 'fail').length,
  };

  return {
    score,
    wordCount: words,
    estimatedPages,
    checks,
    summary,
  };
}
