/* Floating "Download PDF" for the ZevPdf result viewer.
   Vanilla JS (no React/hydration dependency): works immediately after parse,
   even on slow connections. Converts the verbatim R2 HTM (passed in as
   window.__ZV_DOC__) off-screen via html2canvas + jsPDF and downloads a real
   PDF with our footer. No temp file is ever stored on the server. */
(function () {
  if (document.getElementById('zv-viewer-download')) return;
  var docHtml = window.__ZV_DOC__;
  var fileName = window.__ZV_NAME__ || 'necta-results.pdf';
  if (!docHtml) return;

  var style = document.createElement('style');
  style.textContent =
    '#zv-viewer-download{position:fixed;right:18px;bottom:18px;z-index:2147483000;' +
    'display:inline-flex;align-items:center;gap:8px;padding:12px 18px;' +
    'background:#5c0632;color:#fff;border:2px solid #c8a45c;border-radius:999px;' +
    'box-shadow:0 8px 24px rgba(92,6,50,.35);font:700 14px/1.2 Inter,Arial,sans-serif;' +
    'cursor:pointer;text-decoration:none}' +
    '#zv-viewer-download:hover{background:#450425}' +
    '#zv-viewer-download:disabled{opacity:.7;cursor:wait}' +
    '#zv-viewer-download svg{width:17px;height:17px;fill:none;stroke:#f3d9a4;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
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

  function load(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.onload = resolve; s.onerror = function () { reject(new Error(src)); };
      document.head.appendChild(s);
    });
  }
  function footer(pdf, pageNo, total) {
    var w = pdf.internal.pageSize.getWidth(), h = pdf.internal.pageSize.getHeight();
    pdf.setDrawColor(200, 164, 92); pdf.setLineWidth(0.5);
    pdf.line(14, h - 14, w - 14, h - 14);
    pdf.setFont('helvetica', 'bold'); pdf.setFontSize(8.5); pdf.setTextColor(92, 6, 50);
    pdf.text('Download more in www.zevpdf.com', w / 2, h - 9, { align: 'center' });
    pdf.setFont('helvetica', 'normal'); pdf.setFontSize(7.5); pdf.setTextColor(138, 107, 123);
    pdf.text('Page ' + pageNo + ' / ' + total, w - 14, h - 9, { align: 'right' });
  }

  btn.addEventListener('click', async function () {
    if (btn.disabled) return;
    btn.disabled = true;
    var original = label.textContent;
    label.textContent = 'Preparing…';
    var frame = document.createElement('iframe');
    try {
      if (!window.html2canvas) await load('/js/vendor/html2canvas.min.js');
      if (!window.jspdf) await load('/js/vendor/jspdf.umd.min.js');
      label.textContent = 'Converting…';
      frame.style.cssText = 'position:fixed;left:-12000px;top:0;width:1100px;height:3000px;visibility:hidden';
      frame.setAttribute('aria-hidden', 'true');
      document.body.appendChild(frame);
      var doc = frame.contentDocument;
      doc.open(); doc.write(docHtml); doc.close();
      await new Promise(function (res) {
        if (frame.contentDocument.readyState === 'complete') res();
        else frame.addEventListener('load', res, { once: true });
      });
      await new Promise(function (r) { setTimeout(r, 350); });
      btn.style.display = 'none';
      var canvas = await window.html2canvas(frame.contentDocument.body, { scale: 1.4, backgroundColor: '#ffffff', logging: false, windowWidth: 1100 });
      btn.style.display = '';
      var pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var pw = pdf.internal.pageSize.getWidth(), ph = pdf.internal.pageSize.getHeight();
      var margin = 12, footerSpace = 18, availW = pw - margin * 2, availH = ph - margin - footerSpace;
      var pxPerMm = canvas.width / availW;
      var slicePx = Math.max(1, Math.floor(availH * pxPerMm));
      var slices = Math.max(1, Math.ceil(canvas.height / slicePx));
      for (var i = 0; i < slices; i++) {
        var sy = i * slicePx, sh = Math.min(slicePx, canvas.height - sy);
        var slice = document.createElement('canvas');
        slice.width = canvas.width; slice.height = sh;
        slice.getContext('2d').drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
        if (i > 0) pdf.addPage();
        pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, availW, sh / pxPerMm);
        footer(pdf, i + 1, slices);
      }
      pdf.save(fileName);
      label.textContent = 'Downloaded ✓';
      setTimeout(function () { label.textContent = original; }, 2500);
    } catch (err) {
      btn.style.display = '';
      label.textContent = 'Retry PDF';
      console.error('ZevPdf viewer PDF error:', err);
      setTimeout(function () { label.textContent = original; }, 4000);
    } finally {
      frame.remove();
      btn.disabled = false;
    }
  });
})();
