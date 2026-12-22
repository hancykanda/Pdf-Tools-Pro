/**
 * NECTA 2025 SFNA (Standard 4 / Darasa la Nne) and FTNA (Form 2 / Kidato cha Pili)
 * public results ingestion.
 *
 * Sources (official NECTA HTML, no JSON API exists):
 *  - SFNA: https://onlinesys.necta.go.tz/results/2025/sfna/sfna.htm
 *          → results/reg_ps<RG>.htm → distr_ps<RGDD>.htm → ps<RGDDSSS>.htm
 *  - FTNA: https://onlinesys.necta.go.tz/results/2025/ftna/ftna.htm
 *          → results/P<NNNN>.htm (uppercase P, case-sensitive)
 *
 * NECTA does NOT publish candidate names here: studentName is stored as "" and
 * the UI shows "Jina halijachapishwa". SFNA has no aggregate points/divisions
 * (points and division stay null; grade = AVERAGE GRADE from the row).
 * FTNA publishes AGGT (points) and DIV (I–IV / 0).
 *
 * Usage:
 *   npx tsx scripts/ingest-necta-2025.ts --exam=sfna --max-schools=5   # pilot
 *   npx tsx scripts/ingest-necta-2025.ts --exam=both                    # full
 */
import { PrismaClient } from '@prisma/client';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const prisma = new PrismaClient();
const YEAR = 2025;
const BASE = 'https://onlinesys.necta.go.tz/results/2025';
const CHECKPOINT = path.resolve(process.cwd(), 'data', 'necta', 'ingest-checkpoint.json');
const arg = (name: string) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];
const EXAM = arg('exam') || 'both';
const MAX = Number(arg('max-schools') || 0);
const CONCURRENCY = Math.max(1, Math.min(10, Number(arg('concurrency') || 6)));

const done = new Set<string>(existsSync(CHECKPOINT) ? JSON.parse(readFileSync(CHECKPOINT, 'utf8')) : []);
mkdirSync(path.dirname(CHECKPOINT), { recursive: true });

async function html(url: string): Promise<string> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25_000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfResults/1.0)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      return new TextDecoder('windows-1252').decode(buf);
    } catch (e) {
      if (attempt === 1) throw e;
      await new Promise((r) => setTimeout(r, 400));
    }
  }
  return '';
}

const clean = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

function cells(doc: string): string[] {
  return [...doc.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((m) => clean(m[1]));
}

function links(doc: string): string[] {
  return [...doc.matchAll(/href=["']([^"']+\.htm)["']/gi)].map((m) => m[1]);
}

type Std4Row = {
  examYear: number; regionCode: string; regionName: string; districtCode: string; districtName: string;
  schoolCode: string; schoolName: string; candidateNumber: string; studentName: string; gender: string;
  division: string | null; points: number | null; subjects: object; grade: string | null;
};
type Form2Row = Std4Row & { points: number | null };

function parseSubjectsSFNA(text: string): { subjects: Record<string, string>; grade: string | null } {
  const out: Record<string, string> = {};
  let grade: string | null = null;
  for (const m of text.matchAll(/([A-Za-z0-9 &./'-]+?)\s*-\s*([A-F])\b/g)) {
    const key = m[1].trim().replace(/^AVERAGE GRADE$/i, '');
    if (/^AVERAGE GRADE$/i.test(m[1].trim()) || key === 'AVERAGE GRADE') grade = m[2];
    else if (key) out[key] = m[2];
  }
  return { subjects: out, grade };
}

function parseSubjectsFTNA(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of text.matchAll(/([A-Za-z0-9/&. -]+?)\s*-\s*'([A-F])'/g)) {
    const key = m[1].trim();
    if (key) out[key] = m[2];
  }
  return out;
}

async function flushStd4(rows: Std4Row[]) {
  for (let i = 0; i < rows.length; i += 500) {
    await prisma.nectaResultStandard4.createMany({ data: rows.slice(i, i + 500), skipDuplicates: true });
  }
}
async function flushForm2(rows: Form2Row[]) {
  for (let i = 0; i < rows.length; i += 500) {
    await prisma.nectaResultForm2.createMany({ data: rows.slice(i, i + 500), skipDuplicates: true });
  }
}

/** Map FTNA centre names to region/district from our published Tanzania schools (factual cross-reference). */
async function schoolLookup() {
  const schools = await prisma.school.findMany({
    where: { published: true, country: 'Tanzania' },
    select: { name: true, region: true, district: true },
  });
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const map = new Map<string, { regionName: string; districtName: string }>();
  for (const s of schools) {
    const key = norm(s.name.replace(/\b(secondary school|high school|centre|college)\b/gi, ''));
    if (key.length > 6 && !map.has(key)) map.set(key, { regionName: s.region.toUpperCase(), districtName: (s.district || '').toUpperCase() });
  }
  return { map, norm };
}

async function run() {
  let std4Rows: Std4Row[] = [];
  let form2Rows: Form2Row[] = [];
  let pages = 0;

  // ── SFNA ──────────────────────────────────────────────────────────
  if (EXAM === 'sfna' || EXAM === 'both') {
    const idx = await html(`${BASE}/sfna/sfna.htm`);
    const regionLinks = links(idx).filter((l) => /reg_ps\d+\.htm$/i.test(l));
    const districtLinks: { url: string; regionCode: string; regionName: string }[] = [];
    for (const rl of regionLinks) {
      const url = `${BASE}/sfna/results/${rl.split('/').pop()}`;
      const doc = await html(url);
      const heading = clean(doc.match(/<H[1-4][^>]*>([\s\S]*?)<\/H[1-4]>/gi)?.[2]?.replace(/<[^>]+>/g, '') || '');
      const regionName = heading.replace(/^MKOA WA\s*/i, '').trim() || rl;
      const regionCode = (rl.match(/reg_ps(\d+)/i)?.[1] || '').slice(0, 2);
      for (const dl of links(doc).filter((l) => /distr_ps\d+\.htm$/i.test(l))) {
        districtLinks.push({ url: `${BASE}/sfna/results/${dl.split('/').pop()}`, regionCode, regionName });
      }
    }
    const schoolLinks: { url: string; regionCode: string; regionName: string; districtCode: string; districtName: string; schoolCode: string }[] = [];
    for (const d of districtLinks) {
      const doc = await html(d.url);
      const districtCode = (d.url.match(/distr_ps(\d{4})/i)?.[1] || '');
      const heading = [...doc.matchAll(/<H[1-4][^>]*>([\s\S]*?)<\/H[1-4]>/gi)].map((m) => clean(m[1])).join(' ');
      const districtName = heading.replace(/^[^>]*?(HALMASHAURI\/MANISPAA YA|MJI WA|WILAYA YA)\s*/i, '').trim() || districtCode;
      for (const sl of links(doc).filter((l) => /ps\d{7}\.htm$/i.test(l))) {
        schoolLinks.push({ ...d, districtCode, districtName, schoolCode: sl.replace(/\.htm$/i, '').toUpperCase(), url: `${BASE}/sfna/results/${sl.split('/').pop()}` });
      }
    }
    console.log(`[necta-2025] SFNA: ${regionLinks.length} regions, ${districtLinks.length} districts, ${schoolLinks.length} schools`);
    const targets = MAX ? schoolLinks.slice(0, MAX) : schoolLinks;
    for (let i = 0; i < targets.length; i += CONCURRENCY) {
      const batch = targets.slice(i, i + CONCURRENCY);
      const docs = await Promise.all(batch.map(async (s) => {
        if (done.has(s.url)) return '';
        try { return await html(s.url); } catch (e) { console.error('  SFNA fail', s.url, e instanceof Error ? e.message : e); return ''; }
      }));
      for (let j = 0; j < batch.length; j++) {
        const s = batch[j], doc = docs[j];
        if (!doc) continue;
        const cs = cells(doc);
        const bodyText = clean(doc.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' '));
        const schoolName = bodyText.match(/([A-Z][A-Z0-9 &'./-]{2,100}?)\s*-\s*PS\d{7}\b/i)?.[1]?.trim() || '';
        const schoolGrade = doc.match(/DARAJA\s*([A-F])\b/i)?.[1] || null;
        for (let k = 0; k < cs.length; k++) {
          if (!/^PS\d{7}-\d+$/.test(cs[k])) continue;
          const parsed = parseSubjectsSFNA(cs[k + 3] || '');
          std4Rows.push({
            examYear: YEAR, regionCode: s.regionCode, regionName: s.regionName,
            districtCode: s.districtCode, districtName: s.districtName,
            schoolCode: s.schoolCode, schoolName, candidateNumber: cs[k],
            studentName: '', gender: cs[k + 2] || '', division: null, points: null,
            subjects: parsed.subjects, grade: parsed.grade || schoolGrade,
          });
        }
        done.add(s.url); pages++;
      }
      if (std4Rows.length >= 500) { await flushStd4(std4Rows); std4Rows = []; }
      writeFileSync(CHECKPOINT, JSON.stringify([...done]));
      if (pages % 100 === 0) console.log(`[necta-2025] SFNA pages ${pages}/${targets.length}`);
      await new Promise((r) => setTimeout(r, 100));
    }
    if (std4Rows.length) { await flushStd4(std4Rows); std4Rows = []; }
    console.log(`[necta-2025] SFNA done: ${pages} school pages`);
  }

  // ── FTNA ──────────────────────────────────────────────────────────
  if (EXAM === 'form-2' || EXAM === 'both') {
    const lookup = await schoolLookup();
    const idx = await html(`${BASE}/ftna/ftna.htm`);
    const centreLinks = [...new Set(links(idx).map((l) => l.split('/').pop() || '').filter((l) => /^P\d{4}\.htm$/i.test(l)))];
    console.log(`[necta-2025] FTNA: ${centreLinks.length} centres`);
    const targets = MAX ? centreLinks.slice(0, MAX) : centreLinks;
    let okPages = 0;
    for (let i = 0; i < targets.length; i += CONCURRENCY) {
      const batch = targets.slice(i, i + CONCURRENCY);
      const docs = await Promise.all(batch.map(async (f) => {
        const url = `${BASE}/ftna/results/${f}`;
        if (done.has(url)) return '';
        try { return await html(url); } catch (e) { console.error('  FTNA fail', url, e instanceof Error ? e.message : e); return ''; }
      }));
      for (let j = 0; j < batch.length; j++) {
        const doc = docs[j];
        if (!doc) continue;
        const url = `${BASE}/ftna/results/${batch[j]}`;
        const cs = cells(doc);
        const bodyText = clean(doc.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' '));
        const schoolCode = batch[j].replace(/\.htm$/i, '').toUpperCase();
        const schoolName = bodyText.match(/P\d{4}\s*-\s*([A-Z][A-Z0-9 &'./-]{2,100}?)\s*CENTRE\b/i)?.[1]?.trim() || schoolCode;
        const match = lookup.map.get(lookup.norm(schoolName.replace(/\b(secondary school|high school|centre)\b/gi, '')));
        const regionName = match?.regionName || 'OTHER CENTRES';
        const districtName = match?.districtName || 'NOT CLASSIFIED';
        for (let k = 0; k < cs.length; k++) {
          if (!/^P\d{4}\/\d+$/.test(cs[k])) continue;
          const aggt = Number.parseInt(cs[k + 3] || '', 10);
          form2Rows.push({
            examYear: YEAR, regionCode: match ? 'TZ' : 'ZZ', regionName,
            districtCode: match ? 'TZ' : 'ZZ', districtName,
            schoolCode, schoolName, candidateNumber: cs[k], studentName: '',
            gender: cs[k + 2] || '', division: cs[k + 4] || null,
            points: Number.isFinite(aggt) ? aggt : null,
            subjects: parseSubjectsFTNA(cs[k + 5] || ''), grade: null,
          });
        }
        done.add(url); okPages++;
      }
      if (form2Rows.length >= 500) { await flushForm2(form2Rows); form2Rows = []; }
      writeFileSync(CHECKPOINT, JSON.stringify([...done]));
      if (okPages % 100 === 0) console.log(`[necta-2025] FTNA pages ${okPages}/${targets.length}`);
      await new Promise((r) => setTimeout(r, 100));
    }
    if (form2Rows.length) { await flushForm2(form2Rows); form2Rows = []; }
    console.log(`[necta-2025] FTNA done: ${okPages} centre pages`);
  }

  console.log('[necta-2025] DB totals:', await prisma.nectaResultStandard4.count(), 'SFNA,', await prisma.nectaResultForm2.count(), 'FTNA');
  await prisma.$disconnect();
}

run().catch(async (e) => { console.error(e); await prisma.$disconnect(); process.exit(1); });
