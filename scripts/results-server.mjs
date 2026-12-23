/**
 * Lightweight local server for mirrored NECTA result pages.
 * Reads verbatim .htm.gz files, injects the floating PDF-button script and
 * suppresses Maktaba's navmenu logo at response time (stored files untouched),
 * then gzips the response for transfer. No disk expansion needed.
 *
 * nginx: location ^~ /exam-results/ { proxy_pass http://127.0.0.1:3010; ... }
 */
import http from 'node:http';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

const ROOT = '/www/wwwroot/zevpdf.com/public/exam-results';
const PORT = 3010;
const INJECT = '<script src="/js/results-pdf.js" defer></script>';

function inject(html) {
  let s = html.replace(/\/js\/navmenu\.js/g, '/js/navmenu-clean.js');
  if (s.includes('results-pdf.js')) return s;
  if (/<\/body>/i.test(s)) return s.replace(/<\/body>/i, `${INJECT}</body>`);
  if (/<head[^>]*>/i.test(s)) return s.replace(/<head[^>]*>/i, (m) => `${m}${INJECT}`);
  return `${INJECT}${s}`;
}

http.createServer((req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent((req.url || '/').split('?')[0]); }
  catch { res.writeHead(400).end('Bad request'); return; }
  if (!urlPath.startsWith('/exam-results/')) { res.writeHead(404).end('Not found'); return; }
  const rel = urlPath.slice('/exam-results/'.length).replace(/\.gz$/i, '');
  const full = path.resolve(ROOT, rel);
  if (!full.startsWith(ROOT)) { res.writeHead(403).end('Forbidden'); return; }

  let buf = null;
  try {
    if (fs.existsSync(full + '.gz')) buf = zlib.gunzipSync(fs.readFileSync(full + '.gz'));
    else if (fs.existsSync(full)) buf = fs.readFileSync(full);
  } catch { /* 404 */ }
  if (!buf) { res.writeHead(404, { 'Content-Type': 'text/html' }).end('<h1>404 Not Found</h1>'); return; }

  const html = inject(buf.toString('utf8'));
  const accept = String(req.headers['accept-encoding'] || '');
  const gzip = /\bgzip\b/i.test(accept);
  const body = gzip ? zlib.gzipSync(Buffer.from(html), { level: 6 }) : Buffer.from(html);
  res.writeHead(200, {
    'Content-Type': 'text/html',
    ...(gzip ? { 'Content-Encoding': 'gzip' } : {}),
    'Vary': 'Accept-Encoding',
    'Cache-Control': 'public, max-age=0',
  });
  res.end(body);
}).listen(PORT, '127.0.0.1', () => console.log(`results-server listening on 127.0.0.1:${PORT}`));
