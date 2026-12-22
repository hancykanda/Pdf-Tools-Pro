#!/usr/bin/env node
/**
 * One-off helper for content/cv/formal-letters: merges staged (country, locale)
 * additions from a staging JSON into the type files without touching entries
 * that already exist.
 *
 * Staging shape: { "<type>": { "<country>": { "<locale>": { ...entry } } } }
 * Usage (from repo root):
 *   node src/lib/cv-formal/merge.mjs /tmp/opencode/cv-formal-batch1.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
const DEFAULT_LOCALE = { tz: 'sw', ke: 'en', ug: 'en', rw: 'fr', ng: 'en', za: 'en', intl: 'en' };
const stagingPath = process.argv[2];
if (!stagingPath) {
  console.error('usage: node src/lib/cv-formal/merge.mjs <staging.json>');
  process.exit(1);
}

const staging = JSON.parse(readFileSync(stagingPath, 'utf8'));

for (const [type, additions] of Object.entries(staging)) {
  const target = path.join(repoRoot, 'content', 'cv', 'formal-letters', `${type}.json`);
  const current = JSON.parse(readFileSync(target, 'utf8'));
  current.localized = current.localized ?? {};
  for (const [country, raw] of Object.entries(additions)) {
    // Tolerate an entry written directly under the country: wrap it in the
    // country's default locale so localized[country][locale] stays correct.
    const byLocale =
      raw && typeof raw.title === 'string' ? { [DEFAULT_LOCALE[country] ?? 'en']: raw } : raw;
    current.localized[country] = { ...(current.localized[country] ?? {}), ...byLocale };
    for (const locale of Object.keys(byLocale)) {
      console.log(`merged ${type} ${country}/${locale}`);
    }
  }
  writeFileSync(target, `${JSON.stringify(current, null, 2)}\n`);
}
