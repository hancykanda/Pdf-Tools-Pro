/**
 * Publish downloaded Maktaba 2023/2024 result HTM files to public/exam-results/
 * byte-for-byte identical to the downloaded source (no edits inside the HTML).
 * The Maktaba TETEA logo image is suppressed via our local /js/navmenu-clean.js
 * (nginx sub_filter), not by editing HTML files.
 *
 * Also removes any legacy ZevPdf banner from previously mirrored 2025 files,
 * and ensures the results/ hardlink subdirectory exists so NECTA's original
 * relative links resolve unedited.
 *
 * Usage: npx tsx scripts/publish-maktaba-refs.ts
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const REF = path.join(ROOT, 'data', 'maktaba-ref', 'exam-results');
const OUT = path.join(ROOT, 'public', 'exam-results');
const LEGACY_BANNERS = [
  '<div class="zev-results-banner"><a href="/results">← All NECTA Results</a><span>Official NECTA results, mirrored from onlinesys.necta.go.tz for reliable access.</span></div><link rel="stylesheet" href="/results-mirror.css">',
];

async function copyTree(src: string, dest: string) {
  let files = 0;
  for (const e of await fs.readdir(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) {
      files += await copyTree(s, d);
    } else if (/\.(htm|html)$/i.test(e.name)) {
      await fs.mkdir(path.dirname(d), { recursive: true });
      await fs.copyFile(s, d);
      files++;
    }
  }
  return files;
}

async function stripLegacyBanners(dir: string) {
  let fixed = 0;
  for (const f of await fs.readdir(dir)) {
    if (!/\.(htm|html)$/i.test(f)) continue;
    const p = path.join(dir, f);
    const s = await fs.readFile(p, 'utf8');
    let out = s;
    for (const b of LEGACY_BANNERS) out = out.replace(b, '');
    if (out !== s) {
      await fs.writeFile(p, out, 'utf8');
      fixed++;
    }
  }
  return fixed;
}

async function main() {
  // Shared CSS asset; navmenu.js is intentionally our own clean no-op file.
  const cssUrl = 'https://maktaba.tetea.org/css/results.css';
  try {
    const r = await fetch(cssUrl, { signal: AbortSignal.timeout(20000) });
    if (r.ok) await fs.writeFile(path.join(ROOT, 'public/css/results.css'), Buffer.from(await r.arrayBuffer()));
  } catch { /* optional asset */ }

  const count = await copyTree(REF, OUT);
  console.log('published verbatim HTM pages:', count);

  for (const year of ['SFNA2025', 'FTNA2025']) {
    const dir = path.join(OUT, year);
    const removed = await stripLegacyBanners(dir);
    const sub = path.join(dir, 'results');
    await fs.mkdir(sub, { recursive: true });
    let linked = 0;
    for (const f of await fs.readdir(dir)) {
      if (!/\.(htm|html)$/i.test(f)) continue;
      const src = path.join(dir, f);
      const dst = path.join(sub, f);
      try { await fs.link(src, dst); }
      catch (e: unknown) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') {
          await fs.copyFile(src, dst);
        }
      }
      linked++;
    }
    console.log(year, 'legacy banners removed:', removed, '| results/ files:', linked);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
