#!/usr/bin/env node
/**
 * QA for content/cv/formal-letters/*.json (CV Phase 2 Module 1).
 *
 * Checks, per (country, locale, type): JSON parses, required structure,
 * ≥400 original guide words (description + body + faq + howTo + tips),
 * sample letter length, token validity — and flags sentences that are
 * duplicated across country/locale combos of the same type.
 *
 * Run: node src/lib/cv-formal/qa.mjs
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..', 'content', 'cv', 'formal-letters');
const MIN_GUIDE = 400;

const COMMON_TOKENS = ['senderName', 'senderAddress', 'senderContact', 'organization'];
const HEADER_TOKENS = ['date', 'recipientName', 'recipientTitle', 'recipientAddress', 'greetingName', 'greeting'];
const TYPE_TOKENS = {
  resignation: ['lastWorkingDay', 'noticePeriod', 'reason'],
  'leave-request': ['leaveType', 'startDate', 'endDate', 'reason'],
  introduction: ['introducedName', 'introducedRole', 'purpose', 'validity'],
  complaint: ['issue', 'referenceNo', 'desiredAction'],
  reference: ['candidateName', 'relationship', 'period', 'achievement'],
  apology: ['incident', 'incidentDate', 'remedy'],
  'school-leave': ['studentName', 'className', 'schoolName', 'leaveType', 'startDate', 'endDate', 'reason'],
  'school-transfer': ['studentName', 'className', 'currentSchool', 'targetSchool', 'reason'],
  'fee-extension': ['studentName', 'className', 'schoolName', 'term', 'amountDue', 'paymentPlan'],
  'travel-permission': ['destination', 'travelDates', 'chaperone', 'purpose', 'studentName', 'className', 'schoolName'],
};

const words = (s) => String(s ?? '').trim().split(/\s+/).filter(Boolean).length;
const sentences = (s) =>
  String(s ?? '')
    .split(/(?<=[.!?])\s+|\n+/)
    .map((x) => x.trim().toLowerCase().replace(/\s+/g, ' '))
    .filter((x) => words(x) >= 7);

const files = readdirSync(ROOT).filter((f) => f.endsWith('.json')).sort();
let failures = 0;
const comboIndex = [];

for (const file of files) {
  const type = file.replace(/\.json$/, '');
  let data;
  try {
    data = JSON.parse(readFileSync(path.join(ROOT, file), 'utf8'));
  } catch (err) {
    console.log(`FAIL ${file}: JSON parse error: ${err.message}`);
    failures++;
    continue;
  }
  const allowed = [...COMMON_TOKENS, ...(TYPE_TOKENS[type] ?? [])];
  for (const [country, byLocale] of Object.entries(data.localized ?? {})) {
    for (const [locale, entry] of Object.entries(byLocale ?? {})) {
      const id = `${country}/${locale}/${type}`;
      const errs = [];
      const guide =
        words(entry.description) +
        words((entry.body ?? []).join(' ')) +
        words((entry.faq ?? []).map((f) => `${f.q} ${f.a}`).join(' ')) +
        words(
          [entry.howTo?.name, entry.howTo?.description, ...(entry.howTo?.steps ?? []).map((s) => `${s.name} ${s.text}`)].join(' '),
        ) +
        words((entry.tips ?? []).join(' '));

      if (!entry.title) errs.push('missing title');
      if (!entry.metaTitle) errs.push('missing metaTitle');
      if (!entry.metaDescription || entry.metaDescription.length < 80) errs.push('metaDescription too short');
      if (entry.metaDescription && entry.metaDescription.length > 165) errs.push(`metaDescription ${entry.metaDescription.length} chars`);
      if (words(entry.description) < 35) errs.push(`description ${words(entry.description)} words`);
      if ((entry.body ?? []).length < 4) errs.push(`body ${entry.body?.length} paragraphs`);
      if ((entry.faq ?? []).length < 4) errs.push(`faq ${entry.faq?.length}`);
      if ((entry.howTo?.steps ?? []).length < 5) errs.push(`steps ${entry.howTo?.steps?.length}`);
      if ((entry.tips ?? []).length < 5) errs.push(`tips ${entry.tips?.length}`);
      if (words(entry.sampleLetter) < 90) errs.push(`sampleLetter ${words(entry.sampleLetter)} words`);
      if (guide < MIN_GUIDE) errs.push(`guide ${guide} words (< ${MIN_GUIDE})`);

      const unknown = [...new Set([...String(entry.sampleLetter ?? '').matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g)].map((m) => m[1]))].filter(
        (t) => !allowed.includes(t) && !HEADER_TOKENS.includes(t),
      );
      if (unknown.length) errs.push(`unknown tokens: ${unknown.join(', ')}`);
      if (!String(entry.sampleLetter ?? '').includes('{{greeting}}')) errs.push('sampleLetter missing {{greeting}}');

      if (errs.length) {
        failures++;
        console.log(`FAIL ${id}: ${errs.join('; ')}`);
      } else {
        console.log(`ok   ${id.padEnd(34)} guide=${guide}  total=${guide + words(entry.sampleLetter)}`);
      }
      comboIndex.push({
        id,
        type,
        country,
        locale,
        guide,
        body: (entry.body ?? []).join(' '),
        faq: (entry.faq ?? []).map((f) => `${f.q} ${f.a}`).join(' '),
        howTo: [entry.howTo?.name, ...(entry.howTo?.steps ?? []).map((s) => `${s.name} ${s.text}`)].join(' '),
        tips: (entry.tips ?? []).join(' '),
      });
    }
  }
}

// Cross-combo sentence duplication (same type, different country/locale).
const seen = new Map();
let dupes = 0;
for (const combo of comboIndex) {
  const text = `${combo.body} ${combo.faq} ${combo.howTo} ${combo.tips}`;
  for (const s of sentences(text)) {
    if (s.length < 60) continue;
    const key = `${combo.type}::${s}`;
    const prev = seen.get(key);
    if (prev && prev !== combo.id) {
      dupes++;
      console.log(`DUP  ${combo.id} repeats ${prev} — "${s.slice(0, 90)}…"`);
    } else if (!prev) {
      seen.set(key, combo.id);
    }
  }
}

console.log(`\n${comboIndex.length} combos checked, ${failures} failing, ${dupes} duplicated long sentences.`);
process.exit(failures || dupes ? 1 : 0);
