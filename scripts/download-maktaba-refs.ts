/**
 * Download Maktaba 2023/2024 result-page HTML as structural reference.
 * Files are saved under data/maktaba-ref/ (gitignored, never published).
 * Only same-directory .htm/.html branches are followed, exam -> year -> region -> district -> school.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const BASE = 'https://maktaba.tetea.org';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'maktaba-ref');
const CONCURRENCY = 24;
const MAX_PER_YEAR = 35000;

const YEARS = [
  'SFNA2023', 'PSLE2023', 'FTNA2023', 'QT2023', 'CSEE2023',
  'ACSEE2023', 'ACSEE2024', 'DSEE2023', 'DSEE2024',
];

const seen = new Set<string>();
const queued: Record<string, Set<string>> = {};
const queues: Record<string, string[]> = {};
const done: Record<string, number> = {};

function sameBranch(url: string, prefix: string): boolean {
  return url.toLowerCase().startsWith(prefix.toLowerCase()) && /\.(htm|html)$/i.test(url);
}

function extractLinks(html: string, fromUrl: string, prefix: string): string[] {
  const out: string[] = [];
  const re = /href\s*=\s*["']?([^"'\s>]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const raw = m[1].trim();
    if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || /^\/(css|js|wp-|images)/i.test(raw)) continue;
    try {
      const abs = new URL(raw, fromUrl);
      if (abs.protocol !== 'https:' && abs.protocol !== 'http:') continue;
      let u = abs.toString();
      if (u.startsWith('http://maktaba.tetea.org/')) u = 'https://' + u.slice('http://'.length);
      if (!u.startsWith(BASE + '/')) continue;
      u = u.split('#')[0];
      if (sameBranch(u, prefix) && !seen.has(u)) {
        seen.add(u);
        out.push(u);
      }
    } catch { /* ignore bad href */ }
  }
  return out;
}

async function fetchHtml(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'ZevPdf-Results-Research/1.0' } });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch {
      await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
    }
  }
  return null;
}

async function worker(year: string, prefix: string) {
  while (queues[year].length && done[year] < MAX_PER_YEAR) {
    const url = queues[year].shift()!;
    const rel = url.slice((BASE + '/exam-results/').length);
    const dest = path.join(ROOT, 'exam-results', rel);
    let html: string | null = null;
    try { html = await fs.readFile(dest, 'utf8'); } catch { /* fetch below */ }
    if (html === null) {
      html = await fetchHtml(url);
      if (html === null) continue;
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, html, 'utf8');
    }
    done[year]++;
    for (const next of extractLinks(html, url, prefix)) {
      if (!queued[year].has(next)) {
        queued[year].add(next);
        queues[year].push(next);
      }
    }
    if (done[year] % 200 === 0) console.log(`[${year}] ${done[year]} pages, queue ${queues[year].length}`);
  }
  console.log(`[${year}] DONE ${done[year]} pages (queue left ${queues[year].length})`);
}

async function main() {
  await fs.mkdir(ROOT, { recursive: true });
  const landing = await fetchHtml(BASE + '/results');
  if (!landing) throw new Error('Cannot fetch Maktaba /results');
  await fs.writeFile(path.join(ROOT, 'results.html'), landing, 'utf8');

  for (const year of YEARS) {
    const prefix = `${BASE}/exam-results/${year}/`;
    const seeds = extractLinks(landing, BASE + '/results', prefix);
    const initial = seeds.length ? seeds : [prefix + (year.startsWith('SFNA') ? 'sfna.htm' : year.startsWith('FTNA') ? 'ftna.htm' : 'index.htm')];
    queued[year] = new Set(initial);
    queues[year] = initial;
    done[year] = 0;
    seen.clear();
    for (const s of queues[year]) seen.add(s);
    console.log(`[${year}] seed ${queues[year].length}`);
  }

  for (const year of YEARS) {
    const prefix = `${BASE}/exam-results/${year}/`;
    const workers = Array.from({ length: CONCURRENCY }, () => worker(year, prefix));
    await Promise.all(workers);
  }
  console.log('ALL DONE', JSON.stringify(done));
}

main().catch((e) => { console.error(e); process.exit(1); });
