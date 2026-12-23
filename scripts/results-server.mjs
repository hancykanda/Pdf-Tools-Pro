/**
 * Lightweight local server for mirrored NECTA result pages.
 * Serves verbatim .htm.gz contents (no site shell), suppresses Maktaba's
 * navmenu logo at response time and injects the floating PDF-button script.
 * Stored result files are never edited.
 *
 * nginx: location ^~ /exam-results/ { proxy_pass http://127.0.0.1:3010; }
 */
import http from 'node:http';
import fs from 'node:fs';
import zlib from 'node:zlib';
import path from 'node:path';

const ROOT = '/www/wwwroot/zevpdf.com/public/exam-results';
const PORT = 3010;
const INJECT = `<script async src="https://www.googletagmanager.com/gtag/js?id=G-Q31ZXPPEC1"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-Q31ZXPPEC1',{page_title:document.title});</script>
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-PCCH4TVG');</script>
<script src="/js/results-pdf.js?v=4" defer></script>`;

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\s+/g, ' ').trim().slice(0, 90);
}

/** Most NECTA result pages have no <title>, so GA4 reports page_title=(not set).
 *  Derive a descriptive title (exam + year + file/heading) for those pages. */
function derivedTitle(html, rel) {
  const seg = rel.split('/').filter(Boolean);
  const dir = (seg[seg.length - 2] || seg[0] || '').toUpperCase();
  const exam = (dir.match(/^[A-Z]+/) || ['NECTA'])[0];
  const year = (dir.match(/20\d\d/) || [])[0] || '';
  const file = (seg[seg.length - 1] || '').replace(/\.html?$/i, '');
  const h = (html.match(/<h[13][^>]*>([\s\S]*?)<\/h[13]>/i) || [])[1];
  const heading = h ? esc(h.replace(/<[^>]+>/g, ' ')) : '';
  const base = heading || `${exam}${year ? ' ' + year : ''} Exam Results`;
  const suffix = file && !['index', exam.toLowerCase() + '.htm'].includes(file.toLowerCase()) ? ` — ${file}` : '';
  return esc(`${base}${suffix} | ZevPdf`);
}

function inject(html, rel = '') {
  let s = html.replace(/\/js\/navmenu\.js/g, '/js/navmenu-clean.js');
  if (s.includes('results-pdf.js')) return s;
  const needsTitle = !/<title[\s>]/i.test(s);
  const titleTag = needsTitle ? `<title>${derivedTitle(html, rel)}</title>` : '';
  if (/<head[^>]*>/i.test(s)) return s.replace(/<head[^>]*>/i, (m) => `${m}${titleTag}${INJECT}`);
  if (/<body[^>]*>/i.test(s)) return s.replace(/<body[^>]*>/i, (m) => `${m}<head>${titleTag}${INJECT}</head>`);
  return `<head>${titleTag}${INJECT}</head>${s}`;
}

http.createServer((req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent((req.url || '/').split('?')[0]); }
  catch { res.writeHead(400).end('Bad request'); return; }
  if (!urlPath.startsWith('/exam-results/')) { res.writeHead(404).end('Not found'); return; }
  const rel = urlPath.slice('/exam-results/'.length).replace(/\.gz$/i, '');
  const full = path.resolve(ROOT, rel);
  if (!full.startsWith(ROOT)) { res.writeHead(403).end('Forbidden'); return; }
  // Hidden Google-Docs/Word writer iframes embedded in some verbatim result pages
  // reference non-existent *_files/index.html assets. Return empty 204 (no 404 noise).
  if (/_files\/index\.html?$/i.test(rel) || /results-shell\.css$/i.test(rel)) {
    res.writeHead(204, { 'Cache-Control': 'public, max-age=3600' }).end();
    return;
  }
  // Serve local image assets (e.g. strip.jpg) with correct MIME, no HTML wrapping.
  if (/\.(jpe?g|png|gif|webp)$/i.test(rel)) {
    try {
      const img = fs.readFileSync(full + '.gz');
      res.writeHead(200, { 'Content-Type': rel.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg', 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=86400' }).end(img);
      return;
    } catch { /* try raw */ }
    try {
      const img = fs.readFileSync(full);
      res.writeHead(200, { 'Content-Type': rel.toLowerCase().endsWith('.png') ? 'image/png' : 'image/jpeg', 'Cache-Control': 'public, max-age=86400' }).end(img);
      return;
    } catch { res.writeHead(404).end('Not found'); return; }
  }

  let buf = null;
  try {
    if (fs.existsSync(full + '.gz')) buf = zlib.gunzipSync(fs.readFileSync(full + '.gz'));
    else if (fs.existsSync(full)) buf = fs.readFileSync(full);
  } catch { /* 404 */ }
  if (!buf) { res.writeHead(404, { 'Content-Type': 'text/html' }).end('<h1>404 Not Found</h1>'); return; }

  const html = inject(buf.toString('utf8'), rel);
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
