import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { analyzeCv } from './engine';
import type { CvCountry, CvLocale } from '../cv/countries';

const tzSw = JSON.parse(readFileSync('content/cv/checklist/tz/sw.json', 'utf8'));
const zaEn = JSON.parse(readFileSync('content/cv/checklist/za/en.json', 'utf8'));
const enWords = JSON.parse(readFileSync('content/cv/locales/en.json', 'utf8'));
const swWords = JSON.parse(readFileSync('content/cv/locales/sw.json', 'utf8'));

const GOOD_TZ = `JOHN A. MWAKALINGA
Dar es Salaam, Tanzania | +255 712 345 678 | john.mwakalinga@example.com
Date of birth: 12/05/1990 | Marital status: Single | Nationality: Tanzanian
Photo attached

MUHTASARI
Mwalimu wa Hisabati mwenye uzoefu wa miaka mitano katika shule za sekondari.

UZOEFU WA KAZI
- Kusimamia madarasa ya Hisabati kwa wanafunzi 120
- Kuandaa mitihani na kufundisha programu ya NECTA
01/2020 - 12/2022 Mwalimu, Shule ya Sekondari Mzumbe
03/2024 - Sasa Mwalimu, Shule ya Sekondari Azania

ELIMU
2015 - 2019 Shahada ya Ualimu, Chuo Kikuu cha Dar es Salaam

UJUZI
Ujuzi wa kompyuta na mifumo ya usimamizi wa wanafunzi

MAREJELEO
Bw. Peter Mushi, Mkuu wa Shule, +255 713 111 222
`;

const BAD_TEXT = `I am a hardworking person. Experiance in sales. `;

describe('analyzeCv', () => {
  it('scores a strong Tanzania Swahili CV well', () => {
    const result = analyzeCv({
      text: GOOD_TZ,
      country: 'tz',
      locale: 'sw',
      checklist: tzSw,
      wordlist: swWords,
      now: new Date('2026-12-22'),
    });
    expect(result.score).toBeGreaterThanOrEqual(70);
    expect(result.checks.find((c) => c.id === 'contact_email')?.status).toBe('pass');
    expect(result.checks.find((c) => c.id === 'contact_phone')?.status).toBe('pass');
    expect(result.checks.find((c) => c.id === 'work_gaps')?.status).toBe('warn');
  });

  it('flags problems in a weak CV and SA conventions', () => {
    const result = analyzeCv({
      text: `${BAD_TEXT}\nDate of birth: 01/01/1990\nPhoto attached`,
      country: 'za',
      locale: 'en',
      checklist: zaEn,
      wordlist: enWords,
      now: new Date('2026-12-22'),
    });
    expect(result.checks.find((c) => c.id === 'contact_email')?.status).toBe('fail');
    expect(result.checks.find((c) => c.id === 'spelling')?.status).toBe('warn');
    expect(result.checks.find((c) => c.id === 'photo')?.status).toBe('warn');
    expect(result.checks.find((c) => c.id === 'dob')?.status).toBe('warn');
    expect(result.score).toBeLessThan(60);
  });

  it('runs cleanly for every country/locale checklist', () => {
    const root = 'content/cv/checklist';
    const countries = readdirSync(root);
    let count = 0;
    for (const country of countries) {
      const dir = join(root, country);
      for (const file of readdirSync(dir)) {
        if (!file.endsWith('.json')) continue;
        const locale = file.replace('.json', '') as CvLocale;
        const checklist = JSON.parse(readFileSync(join(dir, file), 'utf8'));
        const result = analyzeCv({
          text: GOOD_TZ,
          country: country as CvCountry,
          locale,
          checklist,
          now: new Date('2026-12-22'),
        });
        expect(result.checks.length).toBeGreaterThan(10);
        expect(result.score).toBeGreaterThanOrEqual(0);
        expect(result.score).toBeLessThanOrEqual(100);
        // Every emitted check must have a localized label and status message.
        for (const check of result.checks) {
          expect(check.label).toBeTruthy();
          expect(check.tip).toBeTruthy();
        }
        count++;
      }
    }
    expect(count).toBe(13);
  });

  it('flags future dates and wrong date format', () => {
    const result = analyzeCv({
      text: `Jane Doe
jane@example.com
+254 712 345 678
Nairobi, Kenya
PROFILE
Teacher with TSC No. 123456 experience.
WORK EXPERIENCE
2019-01-15 to 2027-05-01 Teacher, Nairobi
EDUCATION
2015-2019 Bachelor of Education
SKILLS
Teaching`,
      country: 'ke',
      locale: 'en',
      checklist: JSON.parse(readFileSync('content/cv/checklist/ke/en.json', 'utf8')),
      wordlist: enWords,
      now: new Date('2026-12-22'),
    });
    expect(result.checks.find((c) => c.id === 'dates_future')?.status).toBe('warn');
    expect(result.checks.find((c) => c.id === 'dates_format')?.status).toBe('warn');
    expect(result.checks.find((c) => c.id === 'registration')?.status).toBe('pass');
  });
});
