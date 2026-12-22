/**
 * Mirror NECTA 2025 SFNA & FTNA result HTM files locally, byte-for-byte
 * identical to the official NECTA source (no banner, no edits).
 *
 * Output:
 *   public/exam-results/SFNA2025/{sfna.htm,results/{reg_psXX,distr_psXXXX,psXXXXXXX}.htm}
 *   public/exam-results/FTNA2025/{ftna.htm,results/{PXXXX}.htm}
 * The results/ subdirectory holds hardlinks of the flat files so NECTA's
 * original relative links resolve without editing any HTML.
 *
 * Usage: npx tsx scripts/mirror-necta-2025.ts
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';

const BASE = 'https://onlinesys.necta.go.tz/results/2025';
const OUT = path.resolve(process.cwd(), 'public', 'exam-results');
const CONCURRENCY = 8;

async function get(url: string): Promise<string> {
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25_000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfResultsMirror/1.0)' } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return new TextDecoder('utf-8').decode(Buffer.from(await res.arrayBuffer()));
    } catch (e) { if (i === 1) throw e; await new Promise((r) => setTimeout(r, 400)); }
  }
  return '';
}

const basenames = (doc: string, re: RegExp) =>
  [...new Set([...doc.matchAll(/href=["']([^"']+\.htm)["']/gi)].map((m) => m[1].split('/').pop() || '').filter((f) => re.test(f)))];

async function save(dir: string, file: string, html: string) {
  const dest = path.join(dir, file);
  try { await fs.access(dest); return; } catch { /* download */ }
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(dest, html, 'utf8');
}

async function batchFetch(urls: string[]) {
  const out: string[] = [];
  for (let i = 0; i < urls.length; i += CONCURRENCY) {
    const slice = urls.slice(i, i + CONCURRENCY);
    out.push(...await Promise.all(slice.map((u) => get(u).catch(() => ''))));
    await new Promise((r) => setTimeout(r, 80));
  }
  return out;
}

async function mirrorSfna() {
  const dir = path.join(OUT, 'SFNA2025');
  await fs.mkdir(dir, { recursive: true });
  const idx = await get(`${BASE}/sfna/sfna.htm`);
  await save(dir, 'sfna.htm', idx);

  const regionFiles = basenames(idx, /^reg_ps\d+\.htm$/i);
  console.log(`[mirror] SFNA regions ${regionFiles.length}`);
  const regionDocs = await batchFetch(regionFiles.map((f) => `${BASE}/sfna/results/${f}`));
  const districtFiles: string[] = [];
  for (let i = 0; i < regionFiles.length; i++) {
    if (!regionDocs[i]) continue;
    await save(dir, regionFiles[i], regionDocs[i]);
    districtFiles.push(...basenames(regionDocs[i], /^distr_ps\d+\.htm$/i));
  }
  const districts = [...new Set(districtFiles)];
  console.log(`[mirror] SFNA districts ${districts.length}`);
  const districtDocs = await batchFetch(districts.map((f) => `${BASE}/sfna/results/${f}`));
  const schoolFiles: string[] = [];
  for (let i = 0; i < districts.length; i++) {
    if (!districtDocs[i]) continue;
    await save(dir, districts[i], districtDocs[i]);
    schoolFiles.push(...basenames(districtDocs[i], /^ps\d{7}\.htm$/i));
  }
  const schools = [...new Set(schoolFiles)];
  console.log(`[mirror] SFNA schools ${schools.length}`);
  const schoolDocs = await batchFetch(schools.map((f) => `${BASE}/sfna/results/${f}`));
  let saved = 0;
  for (let i = 0; i < schools.length; i++) {
    if (schoolDocs[i]) { await save(dir, schools[i], schoolDocs[i]); saved++; }
    if (i % 2000 === 0) console.log(`[mirror] SFNA school pages ${i}/${schools.length}, saved ${saved}`);
  }
  console.log(`[mirror] SFNA DONE: ${saved}/${schools.length} school files`);
}

async function mirrorFtna() {
  const dir = path.join(OUT, 'FTNA2025');
  await fs.mkdir(dir, { recursive: true });
  const idx = await get(`${BASE}/ftna/ftna.htm`);
  await save(dir, 'ftna.htm', idx);
  const centres = basenames(idx, /^P\d{4}\.htm$/i);
  console.log(`[mirror] FTNA centres ${centres.length}`);
  const docs = await batchFetch(centres.map((f) => `${BASE}/ftna/results/${f}`));
  let saved = 0;
  for (let i = 0; i < centres.length; i++) {
    if (docs[i]) { await save(dir, centres[i], docs[i]); saved++; }
  }
  console.log(`[mirror] FTNA DONE: ${saved}/${centres.length} centre files`);
}

async function main() {
  await mirrorSfna();
  await mirrorFtna();
  for (const year of ['SFNA2025', 'FTNA2025']) {
    const dir = path.join(OUT, year);
    const sub = path.join(dir, 'results');
    await fs.mkdir(sub, { recursive: true });
    for (const f of await fs.readdir(dir)) {
      if (!/\.htm$/i.test(f)) continue;
      try { await fs.link(path.join(dir, f), path.join(sub, f)); }
      catch (e: unknown) { if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e; }
    }
  }
  const a = await fs.readdir(path.join(OUT, 'SFNA2025')).catch(() => []);
  const b = await fs.readdir(path.join(OUT, 'FTNA2025')).catch(() => []);
  console.log('[mirror] final:', a.length, 'SFNA files,', b.length, 'FTNA files');
}

main().catch((e) => { console.error(e); process.exit(1); });
