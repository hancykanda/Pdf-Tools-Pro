/**
 * One-off repair: fill missing/placeholder schoolName on ingested NECTA 2025
 * rows from the official centre/school headings (outside the HTML tables).
 *
 * Usage: npx tsx scripts/repair-necta-names.ts
 */
import { PrismaClient } from '@prisma/client';

const p = new PrismaClient();
const BASE = 'https://onlinesys.necta.go.tz/results/2025';

const clean = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();

async function get(url: string): Promise<string> {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfResults/1.0)' } });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return new TextDecoder('windows-1252').decode(Buffer.from(await r.arrayBuffer()));
    } catch (e) { if (i === 1) throw e; await new Promise((r) => setTimeout(r, 300)); }
  }
  return '';
}

const links = (doc: string) => [...doc.matchAll(/href=["']([^"']+\.htm)["']/gi)].map((m) => m[1]);
const bodyText = (doc: string) => clean(doc.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<script[\s\S]*?<\/script>/gi, ' '));

async function run() {
  // ── SFNA ──
  const idx = await get(`${BASE}/sfna/sfna.htm`);
  const districtPages: string[] = [];
  for (const rl of links(idx).filter((l) => /reg_ps\d+\.htm$/i.test(l))) {
    const d = await get(`${BASE}/sfna/results/${rl.split('/').pop()}`);
    for (const dl of links(d).filter((l) => /distr_ps\d+\.htm$/i.test(l))) {
      districtPages.push(`${BASE}/sfna/results/${dl.split('/').pop()}`);
    }
  }
  const schoolUrls: string[] = [];
  for (const du of districtPages) {
    try {
      const d = await get(du);
      for (const sl of links(d).filter((l) => /ps\d{7}\.htm$/i.test(l))) schoolUrls.push(`${BASE}/sfna/results/${sl.split('/').pop()}`);
    } catch {}
  }
  console.log(`[repair] SFNA school pages ${schoolUrls.length}`);
  let fixed4 = 0;
  for (let i = 0; i < schoolUrls.length; i += 8) {
    const docs = await Promise.all(schoolUrls.slice(i, i + 8).map((u) => get(u).catch(() => '')));
    for (let j = 0; j < docs.length; j++) {
      if (!docs[j]) continue;
      const code = schoolUrls[i + j].split('/').pop()!.replace(/\.htm$/i, '').toUpperCase();
      const name = bodyText(docs[j]).match(/([A-Z][A-Z0-9 &'./-]{2,100}?)\s*-\s*PS\d{7}\b/i)?.[1]?.trim();
      if (!name) continue;
      const r = await p.nectaResultStandard4.updateMany({ where: { examYear: 2025, regionCode: code.slice(2, 4), districtCode: code.slice(2, 6), schoolCode: code, schoolName: '' }, data: { schoolName: name } });
      fixed4 += r.count;
    }
    if (i % 800 === 0) console.log(`[repair] SFNA ${i}/${schoolUrls.length}, updated ${fixed4}`);
    await new Promise((r) => setTimeout(r, 80));
  }
  console.log(`[repair] SFNA names updated: ${fixed4}`);

  // ── FTNA ──
  const fidx = await get(`${BASE}/ftna/ftna.htm`);
  const centres = [...new Set(links(fidx).map((l) => l.split('/').pop() || '').filter((l) => /^P\d{4}\.htm$/i.test(l)))];
  console.log(`[repair] FTNA centre pages ${centres.length}`);
  let fixed2 = 0;
  for (let i = 0; i < centres.length; i += 8) {
    const docs = await Promise.all(centres.slice(i, i + 8).map((f) => get(`${BASE}/ftna/results/${f}`).catch(() => '')));
    for (let j = 0; j < docs.length; j++) {
      if (!docs[j]) continue;
      const code = centres[i + j].replace(/\.htm$/i, '').toUpperCase();
      const name = bodyText(docs[j]).match(/P\d{4}\s*-\s*([A-Z][A-Z0-9 &'./-]{2,100}?)\s*CENTRE\b/i)?.[1]?.trim();
      if (!name) continue;
      const r = await p.nectaResultForm2.updateMany({ where: { examYear: 2025, regionCode: { in: ['TZ', 'ZZ'] }, schoolCode: code }, data: { schoolName: name } });
      fixed2 += r.count;
    }
    await new Promise((r) => setTimeout(r, 80));
  }
  console.log(`[repair] FTNA names updated: ${fixed2}`);
  console.log('[repair] empty SFNA names remaining:', await p.nectaResultStandard4.count({ where: { schoolName: '' } }));
  await p.$disconnect();
}

run().catch(async (e) => { console.error(e); await p.$disconnect(); process.exit(1); });
