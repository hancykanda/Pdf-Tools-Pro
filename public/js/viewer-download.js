/* Floating "Download PDF" for the ZevPdf result viewer.
   Server-side flow: browser asks /api/results-pdf?path=<rel>; the server
   downloads the HTM from R2, converts it to PDF (headless Chromium), returns
   the PDF bytes and deletes its temp files. This script only saves the blob
   locally — nothing is kept on the server. Vanilla JS, works pre-hydration. */
(function () {
  if (document.getElementById('zv-viewer-download')) return;
  var rel = window.__ZV_PATH__;
  if (!rel) return;

  var style = document.createElement('style');
  style.textContent =
    '#zv-viewer-download{position:fixed;right:18px;bottom:18px;z-index:2147483000;' +
    'display:inline-flex;align-items:center;gap:8px;padding:12px 18px;' +
    'background:#5c0632;color:#fff;border:2px solid #c8a45c;border-radius:999px;' +
    'box-shadow:0 8px 24px rgba(92,6,50,.35);font:700 14px/1.2 Inter,Arial,sans-serif;' +
    'cursor:pointer}' +
    '#zv-viewer-download:hover{background:#450425}' +
    '#zv-viewer-download:disabled{opacity:.7;cursor:wait}' +
    '#zv-viewer-download svg{width:17px;height:17px;fill:none;stroke:#f3d9a4;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
    '@media (max-width:480px){#zv-viewer-download{right:12px;bottom:12px;padding:10px 14px;font-size:13px}}' +
    '@media print{#zv-viewer-download{display:none!important}}';
  document.head.appendChild(style);

  var btn = document.createElement('button');
  btn.id = 'zv-viewer-download';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Download this result page as PDF');
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4"/>' +
    '<path d="M4 17v3a1 1 0 001 1h14a1 1 0 001-1v-3"/></svg><span>Download PDF</span>';
  document.body.appendChild(btn);
  var label = btn.querySelector('span');

  function fileName() {
    var seg = rel.split('/').filter(Boolean);
    return (seg.slice(-2).join('-').replace(/\.htm(l)?$/i, '') || 'necta-results') + '.pdf';
  }

  btn.addEventListener('click', async function () {
    if (btn.disabled) return;
    btn.disabled = true;
    var original = label.textContent;
    label.textContent = 'Preparing…';
    try {
      var res = await fetch('/api/results-pdf?path=' + encodeURIComponent(rel), { credentials: 'same-origin' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var blob = await res.blob();
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = fileName();
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      label.textContent = 'Downloaded ✓';
      setTimeout(function () { label.textContent = original; }, 2500);
    } catch (err) {
      label.textContent = 'Retry PDF';
      console.error('ZevPdf viewer PDF error:', err);
      setTimeout(function () { label.textContent = original; }, 4000);
    } finally {
      btn.disabled = false;
    }
  });
})();
