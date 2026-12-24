/* Floating "Download PDF" button for mirrored NECTA result pages.
   Converts the visible result page to a multi-page PDF and adds a branded footer:
   "Download more in www.zevpdf.com". Loaded via nginx sub_filter so the
   underlying verbatim .htm result files are never edited. */
(function () {
  if (document.getElementById('zev-pdf-btn')) return;

  var style = document.createElement('style');
  style.textContent =
    '#zev-actions{position:fixed;right:18px;bottom:18px;z-index:2147483000;' +
    'display:flex;align-items:center;gap:10px}' +
    '#zev-pdf-btn,#zev-home-btn{' +
    'display:inline-flex;align-items:center;gap:8px;padding:12px 18px;' +
    'border-radius:999px;box-shadow:0 8px 24px rgba(92,6,50,.35);' +
    'font:700 14px/1.2 Inter,Arial,sans-serif;cursor:pointer;text-decoration:none;' +
    'transition:transform .15s ease,background .15s ease,border-color .15s ease}' +
    '#zev-pdf-btn{background:#5c0632;color:#fff;border:2px solid #c8a45c}' +
    '#zev-pdf-btn:hover{background:#450425;transform:translateY(-2px)}' +
    '#zev-pdf-btn:disabled{opacity:.7;cursor:wait;transform:none}' +
    '#zev-home-btn{background:#fff;color:#5c0632;border:2px solid #c8a45c}' +
    '#zev-home-btn:hover{background:#fbf2f5;transform:translateY(-2px)}' +
    '#zev-pdf-btn svg,#zev-home-btn svg{width:17px;height:17px;fill:none;stroke-width:2;' +
    'stroke-linecap:round;stroke-linejoin:round}' +
    '#zev-pdf-btn svg{stroke:#f3d9a4}' +
    '#zev-home-btn svg{stroke:#5c0632}' +
    '@media (max-width:480px){#zev-actions{right:12px;bottom:12px;gap:8px}' +
    '#zev-pdf-btn,#zev-home-btn{padding:10px 14px;font-size:13px}}' +
    '@media print{#zev-actions,#zev-pdf-btn,#zev-home-btn{display:none!important}}';
  document.head.appendChild(style);

  var wrap = document.createElement('div');
  wrap.id = 'zev-actions';

  var homeBtn = document.createElement('a');
  homeBtn.id = 'zev-home-btn';
  homeBtn.href = '/';
  homeBtn.setAttribute('aria-label', 'Back to ZevPdf home page');
  homeBtn.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5L12 4l9 7.5"/>' +
    '<path d="M5 10v10h14V10"/><path d="M9.5 20v-6h5v6"/></svg>' +
    '<span>Home</span>';
  wrap.appendChild(homeBtn);

  var btn = document.createElement('button');
  btn.id = 'zev-pdf-btn';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Download this result page as PDF');
  btn.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0 0l-4-4m4 4l4-4"/>' +
    '<path d="M4 17v3a1 1 0 001 1h14a1 1 0 001-1v-3"/></svg>' +
    '<span>Download PDF</span>';
  wrap.appendChild(btn);
  document.body.appendChild(wrap);

  // Funnel telemetry: view -> pdf_start -> pdf_download / pdf_error
  var sid = 'anon';
  try {
    sid = sessionStorage.getItem('zv_sid');
    if (!sid) { sid = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('zv_sid', sid); }
  } catch (e) {}
  function event(name) {
    try {
      var u = '/results-event?e=' + encodeURIComponent(name) +
        '&p=' + encodeURIComponent(location.pathname) +
        '&s=' + encodeURIComponent(sid);
      if (navigator.sendBeacon) navigator.sendBeacon(u);
      else new Image().src = u;
      if (window.gtag) window.gtag('event', name === 'view' ? 'result_view' : name, { page_path: location.pathname, page_title: document.title });
    } catch (e) {}
  }
  event('view');

  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Failed to load ' + src)); };
      document.head.appendChild(s);
    });
  }

  function footer(pdf, pageNo, total) {
    var w = pdf.internal.pageSize.getWidth();
    var h = pdf.internal.pageSize.getHeight();
    pdf.setDrawColor(200, 164, 92);
    pdf.setLineWidth(0.5);
    pdf.line(14, h - 14, w - 14, h - 14);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(8.5);
    pdf.setTextColor(92, 6, 50);
    pdf.text('Download more in www.zevpdf.com', w / 2, h - 9, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(138, 107, 123);
    pdf.text('Page ' + pageNo + ' / ' + total, w - 14, h - 9, { align: 'right' });
  }

  function fileName() {
    var seg = location.pathname.split('/').filter(Boolean);
    var name = seg.slice(-2).join('-').replace(/\.htm(l)?$/i, '') || 'necta-results';
    return name.replace(/[^a-zA-Z0-9_-]/g, '-') + '.pdf';
  }

  btn.addEventListener('click', async function () {
    var label = btn.querySelector('span');
    var original = label.textContent;
    btn.disabled = true;
    event('pdf_start');
    label.textContent = 'Preparing PDF…';
    try {
      if (!window.html2canvas) await loadScript('/js/vendor/html2canvas.min.js');
      if (!window.jspdf) await loadScript('/js/vendor/jspdf.umd.min.js');
      label.textContent = 'Converting…';

      btn.style.display = 'none';
      homeBtn.style.display = 'none';
      var target = document.querySelector('.zv-result-main') || document.body;
      var canvas = await window.html2canvas(target, {
        scale: Math.min(1.6, 16000 / Math.max(1, target.scrollHeight)),
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        windowWidth: document.documentElement.scrollWidth
      });
      btn.style.display = '';
      homeBtn.style.display = '';

      var jsPDF = window.jspdf.jsPDF;
      var pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var pw = pdf.internal.pageSize.getWidth();
      var ph = pdf.internal.pageSize.getHeight();
      var margin = 12;
      var footerSpace = 18;
      var availW = pw - margin * 2;
      var availH = ph - margin - footerSpace;
      var pxPerMm = canvas.width / availW;
      var slicePx = Math.floor(availH * pxPerMm);
      var slices = Math.max(1, Math.ceil(canvas.height / slicePx));

      for (var i = 0; i < slices; i++) {
        var sy = i * slicePx;
        var sh = Math.min(slicePx, canvas.height - sy);
        var slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = sh;
        slice.getContext('2d').drawImage(canvas, 0, sy, canvas.width, sh, 0, 0, canvas.width, sh);
        if (i > 0) pdf.addPage();
        pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, availW, sh / pxPerMm);
        footer(pdf, i + 1, slices);
      }
      pdf.save(fileName());
      event('pdf_download');
      label.textContent = 'Downloaded ✓';
      setTimeout(function () { label.textContent = original; }, 2500);
    } catch (err) {
      event('pdf_error');
      btn.style.display = '';
      homeBtn.style.display = '';
      label.textContent = 'Retry PDF';
      console.error('ZevPdf result PDF error:', err);
      setTimeout(function () { label.textContent = original; }, 4000);
    } finally {
      btn.disabled = false;
    }
  });
})();
