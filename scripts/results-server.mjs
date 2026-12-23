/**
 * Lightweight local server for mirrored NECTA result pages.
 * Reads verbatim .htm.gz files, wraps the original result body in ZevPdf's full
 * site shell (main header, quick module links, ad slots, related posts/guides,
 * footer), injects the PDF-button script, and gzips the response.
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

const HEADER = `<header class="zv-header">
  <div class="zv-header-inner">
    <a href="/" class="zv-logo" aria-label="ZevPdf home"><img src="/branding/logo-header.webp" alt="ZevPdf"></a>
    <nav class="zv-nav" aria-label="Main navigation">
      <div class="zv-group"><button type="button">Education <span class="zv-caret">▾</span></button><div class="zv-group-menu">
        <a href="/schools">Schools in Tanzania</a><a href="/past-papers">Past Papers</a>
        <a href="/notes">Study Notes</a><a href="/books">TIE Books</a>
        <a href="/books-analysis">Book Analysis</a><a href="/learn">Study Guides</a>
        <a href="/schools/rankings">School Rankings</a><a href="/schools/compare">Compare Schools</a>
      </div></div>
      <div class="zv-group"><button type="button">PDF Tools <span class="zv-caret">▾</span></button><div class="zv-group-menu">
        <a href="/tools">All PDF Tools (33)</a><a href="/tools/merge">Merge PDF</a>
        <a href="/tools/split">Split PDF</a><a href="/tools/compress">Compress PDF</a>
        <a href="/tools/pdf-to-word">PDF to Word</a><a href="/tools/word-to-pdf">Word to PDF</a>
        <a href="/tools/jpg-to-pdf">JPG to PDF</a><a href="/tools/rotate-pdf">Rotate PDF</a>
      </div></div>
      <div class="zv-group"><button type="button">Results <span class="zv-caret">▾</span></button><div class="zv-group-menu">
        <a href="/results">All NECTA Results</a><a href="/results/standard-4">Standard 4 Browser</a>
        <a href="/results/form-2">Form 2 Browser</a><a href="/schools/results">CSEE / ACSEE</a>
        <a href="/learn/jinsi-ya-kuangalia-hali-ya-mkopo-wa-heslb-olams">HESLB Loan Guide</a>
      </div></div>
      <div class="zv-group"><button type="button">Careers <span class="zv-caret">▾</span></button><div class="zv-group-menu">
        <a href="/jobs">Daily Jobs</a><a href="/cv">CV Suite</a>
        <a href="/cv/tz/letters">Formal Letters</a><a href="/cv/tz/application-emails">Application Emails</a>
        <a href="/cv/tz/checklists">Portal Checklists</a>
      </div></div>
      <a href="/contact">Contact</a>
    </nav>
    <div class="zv-actions">
      <a href="/search" aria-label="Search">Search</a>
      <a href="/sign-in" class="zv-hide-sm">Log in</a>
      <a href="/sign-up" class="zv-cta">Sign up</a>
    </div>
  </div>
</header>
<div class="zv-strip">
  <strong>More on ZevPdf:</strong>
  <a href="/tools">Free PDF Tools</a>·<a href="/cv">CV Suite</a>·<a href="/schools">Schools Directory</a>·
  <a href="/jobs">Daily Jobs</a>·<a href="/past-papers">Past Papers</a>·<a href="/notes">Study Notes</a>·
  <a href="/books">TIE Books</a>
</div>`;

const AD_TOP = `<div class="zv-ad" data-ad-slot="placeholder" role="complementary" aria-label="Advertisement">Advertisement</div>`;
const AD_BOTTOM = `<div class="zv-ad tall" data-ad-slot="placeholder" role="complementary" aria-label="Advertisement">Advertisement</div>`;

const RELATED = `<section class="zv-related">
  <h2>Explore more on ZevPdf</h2>
  <p class="zv-sub">Everything you need after checking your NECTA results — build a CV, find a school, convert documents or prepare for the next exam.</p>
  <div class="zv-cards">
    <a class="zv-card" href="/cv"><div class="zv-card-icon">📄</div><strong>CV Suite</strong><span>Create a CV, write application letters and prepare for interviews.</span></a>
    <a class="zv-card" href="/tools"><div class="zv-card-icon">🛠️</div><strong>33 Free PDF Tools</strong><span>Merge, split, compress, convert, edit, sign and OCR PDFs online.</span></a>
    <a class="zv-card" href="/schools"><div class="zv-card-icon">🏫</div><strong>Schools Directory</strong><span>Find primary, secondary and vocational schools across Tanzania.</span></a>
    <a class="zv-card" href="/jobs"><div class="zv-card-icon">💼</div><strong>Daily Jobs</strong><span>Fresh job openings from official Tanzanian portals.</span></a>
    <a class="zv-card" href="/past-papers"><div class="zv-card-icon">📝</div><strong>Past Papers</strong><span>NECTA exam papers by level, subject and year.</span></a>
    <a class="zv-card" href="/notes"><div class="zv-card-icon">📚</div><strong>Study Notes</strong><span>Revision notes and summaries for Form 1–6 and Standard 1–7.</span></a>
    <a class="zv-card" href="/books"><div class="zv-card-icon">📖</div><strong>TIE Books</strong><span>Read and download Tanzanian Institute of Education books.</span></a>
    <a class="zv-card" href="/learn"><div class="zv-card-icon">💡</div><strong>Study Guides</strong><span>Practical guides on results, exams, HESLB and careers.</span></a>
  </div>
  <div class="zv-guides">
    <h2>Helpful guides</h2>
    <div class="zv-guide-list">
      <a href="/learn/matokeo-ya-darasa-la-nne-2026-necta-na-mwongozo-kamili">Matokeo ya Darasa la Nne 2026 — Mwongozo wa Kiswahili</a>
      <a href="/learn/matokeo-ya-kidato-cha-pili-2026-ftna-results-guide">Matokeo ya Kidato cha Pili 2026 — Mwongozo</a>
      <a href="/learn/jinsi-ya-kuangalia-hali-ya-mkopo-wa-heslb-olams">Jinsi ya Kuangalia Hali ya Mkopo wa HESLB (OLAMS)</a>
      <a href="/results">Browse all NECTA exam results by year (2020–2026)</a>
    </div>
  </div>
</section>`;

const FOOTER = `<footer class="zv-footer">
  <div class="zv-footer-inner">
    <div class="zv-footer-grid">
      <div>
        <img src="/branding/logo-footer.webp" alt="ZevPdf">
        <p>ZevPdf is a Tanzanian education hub for NECTA results, past papers, study notes, TIE books, schools and free PDF tools.</p>
      </div>
      <div><h3>Education</h3><ul>
        <li><a href="/results">NECTA Results</a></li><li><a href="/schools">Schools Directory</a></li>
        <li><a href="/past-papers">Past Papers</a></li><li><a href="/notes">Study Notes</a></li>
        <li><a href="/books">TIE Books</a></li><li><a href="/learn">Study Guides</a></li>
      </ul></div>
      <div><h3>Tools &amp; Careers</h3><ul>
        <li><a href="/tools">Free PDF Tools</a></li><li><a href="/cv">CV Suite</a></li>
        <li><a href="/cv/tz/letters">Formal Letters</a></li><li><a href="/jobs">Daily Jobs</a></li>
      </ul></div>
      <div><h3>Useful links</h3><ul>
        <li><a href="/search">Search</a></li><li><a href="/about">About</a></li>
        <li><a href="/contact">Contact</a></li><li><a href="/faq">FAQ</a></li>
        <li><a href="/privacy">Privacy</a></li><li><a href="/terms">Terms</a></li>
      </ul></div>
    </div>
    <div class="zv-footer-bottom"><span>© ZevPdf · Tanzania</span><span>Result pages are mirrored verbatim from official NECTA and Maktaba by TETEA sources.</span></div>
  </div>
</footer>`;

const NAV_JS = `<script>
document.querySelectorAll('.zv-group > button').forEach(function(b){
  b.addEventListener('click',function(e){ e.stopPropagation(); var g=b.parentElement; var open=g.classList.contains('open'); document.querySelectorAll('.zv-group.open').forEach(function(x){x.classList.remove('open')}); if(!open) g.classList.add('open'); });
});
document.addEventListener('click',function(){ document.querySelectorAll('.zv-group.open').forEach(function(x){x.classList.remove('open')}); });
</script>`;

function escapeHtml(s) {
  return String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

function titleFrom(rel) {
  const seg = rel.split('/').filter(Boolean);
  const exam = (seg[0] || 'NECTA').toUpperCase();
  const year = exam.match(/20\d\d/)?.[0] || '';
  return `${exam} ${year} Exam Results — ZevPdf`;
}

function wrap(html, rel) {
  // Preserve original inline <style> blocks so result tables keep their look.
  const styles = [...html.matchAll(/<style[^>]*>[\s\S]*?<\/style>/gi)].map((m) => m[0]).join('\n');
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)(<\/body>|$)/i);
  let body = bodyMatch ? bodyMatch[1] : html.replace(/<html[\s\S]*?>/i, '');
  body = body.replace(/<script[^>]*\/js\/navmenu\.js[^>]*>\s*<\/script>/gi, '');
  const title = (html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1]?.trim() || titleFrom(rel);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} | ZevPdf</title>
<link rel="stylesheet" href="/results-shell.css">
${styles}
</head><body class="zv-shell">
${HEADER}
${AD_TOP}
<div class="zv-main-wrap">
  <div class="zv-breadcrumb"><a href="/">Home</a> › <a href="/results">Exam Results</a> › ${escapeHtml(rel.split('/')[0] || 'NECTA')}</div>
  <main class="zv-result-main">${body}</main>
</div>
${RELATED}
${AD_BOTTOM}
${FOOTER}
${NAV_JS}
<script src="/js/results-pdf.js" defer></script>
</body></html>`;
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

  const html = wrap(buf.toString('utf8'), rel);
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
