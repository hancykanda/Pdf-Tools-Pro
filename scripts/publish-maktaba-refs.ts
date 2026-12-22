/**
 * Publish downloaded Maktaba 2023/2024 result HTM files to public/exam-results/.
 * Result HTML is kept verbatim (all rows, candidate entries and grades untouched).
 * Only the Maktaba TETEA logo/image and their Google Analytics tag are removed,
 * and our attribution banner + stylesheet are injected at the top.
 *
 * Usage: npx tsx scripts/publish-maktaba-refs.ts
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const REF = path.join(ROOT, 'data', 'maktaba-ref', 'exam-results');
const OUT = path.join(ROOT, 'public', 'exam-results');
// Inline-styled banner only, so the source's own CSS/inline styles render unchanged.
const BANNER = `<div class="zev-results-banner" style="background:#5c0632;color:#fff;padding:10px 16px;font-size:13px;display:flex;flex-wrap:wrap;gap:12px;align-items:center;border-bottom:3px solid #c8a45c;font-family:Arial,Helvetica,sans-serif"><a href="/results" style="color:#f3d9a4;font-weight:700;text-decoration:none">← All NECTA Results</a><span style="opacity:.85">Official NECTA results archive (2023/2024), mirrored from Maktaba by TETEA for reliable access. Verify with NECTA or your school for official certificates.</span></div>`;

function clean(html: string): string {
  let s = html.replace(/^\uFEFF/, '');
  // Remove Maktaba TETEA logo/image (and its empty widget wrapper)
  s = s.replace(/<aside[^>]*id="media_image-3"[\s\S]*?<\/aside>/gi, '');
  s = s.replace(/<img[^>]*maktaba\.tetea\.org[^>]*>/gi, '');
  s = s.replace(/<img[^>]*logo[^>]*>/gi, '');
  // Remove their Google Analytics tag (do not send our visitors' data to Maktaba GA)
  s = s.replace(/<script[^>]*googletagmanager\.com\/gtag\/js\?id=G-0Q516VDK3K[^>]*>\s*<\/script>/gi, '');
  s = s.replace(/<script>[\s\S]*?gtag\('config',\s*'G-0Q516VDK3K'[\s\S]*?<\/script>/gi, '');
  // Inject attribution banner right after <body ...>
  s = /<body[^>]*>/i.test(s)
    ? s.replace(/<body[^>]*>/i, (m) => `${m}${BANNER}`)
    : `${BANNER}${s}`;
  return s;
}

async function copyTree(src: string, dest: string) {
  let files = 0;
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const e of entries) {
    const s = path.join(src, e.name);
    const d = path.join(dest, e.name);
    if (e.isDirectory()) {
      files += await copyTree(s, d);
    } else if (/\.(htm|html)$/i.test(e.name)) {
      const html = await fs.readFile(s, 'utf8');
      await fs.mkdir(path.dirname(d), { recursive: true });
      await fs.writeFile(d, clean(html), 'utf8');
      files++;
    }
  }
  return files;
}

async function main() {
  // Shared CSS/JS referenced by Maktaba result pages
  for (const [url, dest] of [
    ['https://maktaba.tetea.org/css/results.css', 'public/css/results.css'],
    ['https://maktaba.tetea.org/js/navmenu.js', 'public/js/navmenu.js'],
    ['https://maktaba.tetea.org/exam-results/FTNA2023/strip.jpg', 'public/exam-results/FTNA2023/strip.jpg'],
  ] as const) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(20000) });
      if (r.ok) {
        const p = path.join(ROOT, dest);
        await fs.mkdir(path.dirname(p), { recursive: true });
        await fs.writeFile(p, Buffer.from(await r.arrayBuffer()));
        console.log('asset', dest);
      }
    } catch { /* optional asset */ }
  }
  const count = await copyTree(REF, OUT);
  console.log('published HTM pages:', count);

  // Official NECTA 2025 entry pages (sfna.htm / ftna.htm) link to results/<file>.htm,
  // while all subsequent stages link to flat <file>.htm. Provide the results/
  // subdirectory as hardlinks so all original relative links resolve unedited.
  for (const year of ['SFNA2025', 'FTNA2025']) {
    const dir = path.join(OUT, year);
    const sub = path.join(dir, 'results');
    await fs.mkdir(sub, { recursive: true });
    let linked = 0;
    for (const f of await fs.readdir(dir)) {
      if (!/\.(htm|html)$/i.test(f)) continue;
      const src = path.join(dir, f);
      const dst = path.join(sub, f);
      try { await fs.link(src, dst); linked++; }
      catch (e: unknown) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') {
          await fs.copyFile(src, dst);
          linked++;
        }
      }
    }
    console.log(year, 'results/ hardlinks:', linked);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
