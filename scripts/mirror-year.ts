/**
 * Mirror one exam/year branch verbatim as gzip-compressed .htm.gz files.
 * Downloaded bytes are stored unmodified (gzip_static serves exact original
 * bytes on request). Resumable; skips existing .gz files.
 *
 * Usage:
 *   npx tsx scripts/mirror-year.ts <DIR> <ENTRY_URL> [concurrency] [maxPages]
 * Example:
 *   npx tsx scripts/mirror-year.ts SFNA2018 https://maktaba.tetea.org/exam-results/SFNA2018/sfna.htm 12 40000
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT = path.resolve(process.cwd(), 'public', 'exam-results');
const [dir, entry, concArg = '12', maxArg = '40000'] = process.argv.slice(2);
if (!dir || !entry) {
  console.error('Usage: mirror-year.ts <DIR> <ENTRY_URL> [concurrency] [maxPages]');
  process.exit(1);
}
const CONCURRENCY = Number(concArg) || 12;
const MAX_PAGES = Number(maxArg) || 40000;
const urlObj = new URL(entry);
const PREFIX = `${urlObj.origin}${urlObj.pathname.slice(0, urlObj.pathname.lastIndexOf('/') + 1)}`;
const DEST = path.join(OUT, dir);
const seen = new Set<string>([entry]);
const queue: string[] = [entry];
let done = 0;

function links(html: string, from: string): string[] {
  const out: string[] = [];
  const re = /href\s*=\s*["']?([^"'\s>]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    const raw = m[1].trim().replace(/\\/g, '/');
    if (!raw || raw.startsWith('#') || raw.startsWith('javascript:') || /^\/(css|js|wp-|images)/i.test(raw)) continue;
    try {
      const u = new URL(raw, from);
      let s = u.toString().split('#')[0];
      if (s.startsWith('http://maktaba.tetea.org/')) s = 'https://' + s.slice('http://'.length);
      if (!s.startsWith(PREFIX) || !/\.(htm|html)$/i.test(s)) continue;
      if (!seen.has(s)) { seen.add(s); out.push(s); }
    } catch { /* ignore */ }
  }
  return out;
}

async function freeGb(): Promise<number> {
  try { const st = await fs.statfs(OUT); return Number(st.bavail) * Number(st.bsize) / 1024 ** 3; }
  catch { return 99; }
}

async function fetchBuffer(url: string): Promise<Buffer | null> {
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(25000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfArchive/1.0)' } });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return Buffer.from(await r.arrayBuffer());
    } catch { await new Promise((r) => setTimeout(r, 400 * (i + 1))); }
  }
  return null;
}

async function worker() {
  while (queue.length && done < MAX_PAGES) {
    if (await freeGb() < 1.5) { console.log('[guard] low disk, stopping'); break; }
    const url = queue.shift();
    if (!url) break;
    const rel = url.slice(PREFIX.length).replace(/\\/g, '/');
    if (!rel || rel.includes('..')) continue;
    const dest = path.join(DEST, rel + '.gz');
    let buf: Buffer | null = null;
    try { buf = zlib.gunzipSync(await fs.readFile(dest)); done++; }
    catch { /* download below */ }
    if (!buf) {
      buf = await fetchBuffer(url);
      if (!buf) continue;
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, zlib.gzipSync(buf, { level: 6 }));
      done++;
    }
    // Reconstruct links even for resumed files, so no branch is missed.
    const text = new TextDecoder('utf-8', { fatal: false }).decode(buf);
    for (const next of links(text, url)) queue.push(next);
    if (done % 200 === 0) console.log(`[${dir}] ${done} pages, queue ${queue.length}`);
  }
}

async function main() {
  await fs.mkdir(DEST, { recursive: true });
  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  console.log(`[${dir}] DONE ${done} pages, queue left ${queue.length}`);
}
main().catch((e) => { console.error(e); process.exit(1); });
