import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, BookOpen, Briefcase, FileText, GraduationCap, School, Trophy, Wrench } from 'lucide-react';
import { pageMetadata } from '@/lib/seo';

/**
 * Verbatim NECTA result viewer.
 *
 * Serves mirrored .htm result pages inside the normal ZevPdf site layout
 * (header/footer from (public)/layout.tsx) WITHOUT editing the result HTML:
 * the original body markup is placed unchanged inside a Shadow DOM
 * (<template shadowrootmode="open">, with attachShadow() fallback) together
 * with the file's own <style> blocks, so site CSS cannot affect it and the
 * file's own BGCOLOR/TEXT/LINK/VLINK colors are preserved.
 *
 * Relative links inside the shadow content resolve against the document URL,
 * so sibling links (reg_ps01.htm, ps0101001.htm, P0110.htm ...) keep working
 * because this route mirrors the archive folder structure exactly.
 */
export const dynamic = 'force-dynamic';

const R2_BASE = 'https://cdn.zevpdf.com/exam-results';

type ParsedResult = {
  title: string;
  styles: string;
  bodyInner: string;
  bgColor: string;
  textColor: string;
  linkColor: string;
  vlinkColor: string;
};

function parseAttrs(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of tag.matchAll(/([a-zA-Z-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
    out[m[1].toLowerCase()] = (m[2] ?? m[3] ?? m[4] ?? '').trim();
  }
  return out;
}

async function fetchResultHtml(rel: string): Promise<string | null> {
  const segs = rel.split('/');
  const candidates = [
    rel,
    rel.replace(/\/results\/results\//, '/results/'),
    segs.length > 2 ? `${segs[0]}/${segs[segs.length - 1]}` : '',
    segs.length > 2 ? `${segs[0]}/results/${segs[segs.length - 1]}` : '',
  ].filter((v, i, a) => v && a.indexOf(v) === i);
  for (const cand of candidates) {
    try {
      const res = await fetch(`${R2_BASE}/${cand}`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ZevPdfResultsViewer/1.0)' },
        signal: AbortSignal.timeout(20000),
        next: { revalidate: 86400 },
      });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length === 0) continue;
      return new TextDecoder('windows-1252').decode(buf);
    } catch { /* try next candidate */ }
  }
  return null;
}

/**
 * Tag compact summary tables with a viewer-only class so the wide-table
 * min-widths in the shadow CSS do not stretch them (REFERRED column stays
 * normal width). The verbatim HTM on disk/R2 is untouched — this only
 * annotates the copy served by this viewer.
 * Detection: (a) a "MADARAJA YA UFAULU" / "DIVISION PERFORMANCE SUMMARY"
 * heading immediately before a table (the table right after the heading),
 * or (b) a REFERRED header cell near the start of the table's own content
 * (before any nested table). Existing class attributes are merged, not
 * overwritten (SFNA summaries carry class="tbl").
 */
function tagSummaryTables(bodyInner: string): string {
  const tagRe = /<table\b[^>]*>/gi;
  const tags: { index: number; tag: string }[] = [];
  let m: RegExpExecArray | null;
  while ((m = tagRe.exec(bodyInner)) !== null) tags.push({ index: m.index, tag: m[0] });
  if (!tags.length) return bodyInner;

  const toTag = new Set<number>();
  const markerRe = /MADARAJA YA UFAULU|DIVISION PERFORMANCE SUMMARY/gi;
  let mm: RegExpExecArray | null;
  while ((mm = markerRe.exec(bodyInner)) !== null) {
    const from = mm.index + mm[0].length;
    const slice = bodyInner.slice(from, from + 400);
    const closeIdx = slice.search(/<\/table\s*>/i);
    const next = tags.find((t) => t.index >= from && t.index < from + 400);
    if (next && (closeIdx === -1 || next.index - from < closeIdx)) toTag.add(next.index);
  }
  tags.forEach((t, i) => {
    const endBound = i + 1 < tags.length ? tags[i + 1].index : t.index + 900;
    const head = bodyInner.slice(t.index, Math.min(t.index + 900, endBound));
    if (/<th\b[^>]*>\s*REFERRED\s*<\/th>/i.test(head)) toTag.add(t.index);
  });
  if (!toTag.size) return bodyInner;

  const addClass = (tag: string) => {
    const cm = tag.match(/\bclass\s*=\s*("([^"]*)"|'([^']*)')/i);
    if (cm) {
      const val = cm[2] ?? cm[3] ?? '';
      if (val.split(/\s+/).includes('zv-summary-table')) return tag;
      const quote = cm[1][0];
      return tag.replace(cm[0], `class=${quote}${val ? `${val.trim()} ` : ''}zv-summary-table${quote}`);
    }
    return tag.replace(/<table/i, '<table class="zv-summary-table"');
  };

  return tags
    .filter((t) => toTag.has(t.index))
    .sort((a, b) => b.index - a.index)
    .reduce((acc, t) => acc.slice(0, t.index) + addClass(t.tag) + acc.slice(t.index + t.tag.length), bodyInner);
}

async function readResult(rel: string): Promise<ParsedResult | null> {
  if (!/\.(htm|html)$/i.test(rel)) return null;
  const html = await fetchResultHtml(rel);
  if (!html) return null;

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : 'NECTA Exam Results';
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  const bodyTag = html.match(/<body[^>]*>/i)?.[0] || '<body>';
  const attrs = parseAttrs(bodyTag);
  const bodyInner = tagSummaryTables(html
    .replace(/[\s\S]*?<body[^>]*>/i, '')
    .replace(/<\/body>[\s\S]*$/i, ''));

  return {
    title,
    styles,
    bodyInner,
    bgColor: attrs.bgcolor || '#ffffff',
    textColor: attrs.text || '#000080',
    linkColor: attrs.link || '#0000ff',
    vlinkColor: attrs.vlink || '#800080',
  };
}

async function resolveParams(params: Promise<{ path: string[] }>) {
  const { path: segs } = await params;
  const rel = segs.join('/');
  if (!rel || rel.split('/').some((s) => s === '..' || s === '.') || !/\.(htm|html)$/i.test(rel)) notFound();
  return rel;
}

export async function generateMetadata({ params }: { params: Promise<{ path: string[] }> }): Promise<Metadata> {
  const rel = await resolveParams(params);
  const parsed = await readResult(rel);
  if (!parsed) return pageMetadata({ title: 'Result not found', description: 'This NECTA result page is not available.', path: '/results' });
  return pageMetadata({
    title: `${parsed.title} | ZevPdf`,
    description: `Official NECTA result page mirrored verbatim on ZevPdf (${rel}).`,
    path: `/results/view/${rel}`,
  });
}

export default async function ResultViewerPage({ params }: { params: Promise<{ path: string[] }> }) {
  const rel = await resolveParams(params);
  const parsed = await readResult(rel);
  if (!parsed) notFound();

  const pdfName = `${rel.split('/').filter(Boolean).slice(-2).join('-').replace(/\.htm(l)?$/i, '') || 'necta-results'}.pdf`;

  const shadowContent = `<template shadowrootmode="open"><style>${parsed.styles}
:host{display:block}
.zv-result-doc{background:${parsed.bgColor};color:${parsed.textColor};padding:14px 16px;min-width:0;zoom:.84}
.zv-result-doc table{min-width:640px}
.zv-result-doc table:has(tbody td:nth-child(5)){min-width:900px}
.zv-result-doc table:has(tbody td:nth-child(5)) td:last-child{min-width:450px}
.zv-result-doc td,.zv-result-doc th{padding:4px 6px;vertical-align:middle}
.zv-result-doc table.zv-summary-table{min-width:0 !important;width:auto !important}
.zv-result-doc table.zv-summary-table td:last-child,.zv-result-doc table.zv-summary-table th:last-child{min-width:0 !important}
@media (max-width:640px){.zv-result-doc{padding:8px}}
@media print{.zv-result-doc table{min-width:0 !important;width:100% !important}.zv-result-doc table td:last-child{min-width:0 !important}.zv-result-doc table.zv-summary-table{width:auto !important}}
.zv-result-doc a{color:${parsed.linkColor}}
.zv-result-doc a:visited{color:${parsed.vlinkColor}}
</style><div class="zv-result-doc">${parsed.bodyInner}</div></template>`;

  return (
    <div className="w-full min-w-0 px-2 py-4 sm:px-4 sm:py-5">
      <style>{`
        /* Keep the footer scroll-to-top clear of the floating Download PDF pill */
        button[aria-label="Scroll back to top"] { bottom: 84px !important; }
        @media print {
          header, footer, nav, .zv-no-print { display: none !important; }
          body { background: #fff !important; }
          .zv-result-wrap { overflow: visible !important; }
          button[aria-label="Scroll back to top"] { display: none !important; }
        }
        @page { size: A4 landscape; margin: 10mm; }
      `}</style>

      {/* Toolbar (hidden in print) */}
      <div className="zv-no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/results"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#dcc3cf] bg-white px-4 py-2 text-sm font-bold text-[#5c0632] shadow-sm transition hover:border-[#c8a45c] hover:bg-[#fbf2f5]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to results
          </Link>
        </div>
      </div>

      <p className="zv-no-print mb-2 text-xs font-semibold text-[#8a6b7b] sm:hidden">Sogeza kulia kuona zaidi →</p>
      <p className="zv-no-print mb-3 hidden text-xs text-gray-500 sm:block">
        Official NECTA result page shown exactly as published, mirrored verbatim on ZevPdf. Verify certificates with NECTA or your school.
      </p>

      {/* Verbatim result inside Shadow DOM */}
      <div
        className="zv-result-wrap w-full min-w-0 max-w-full overflow-x-auto rounded-xl border border-[#ecd8e1] bg-white shadow-sm"
        dangerouslySetInnerHTML={{ __html: shadowContent }}
      />
      <script
        dangerouslySetInnerHTML={{
          __html: `(function(){var w=document.querySelector('.zv-result-wrap');if(!w||w.shadowRoot)return;var t=w.querySelector('template');if(!t||!t.content)return;var s=w.attachShadow({mode:'open'});s.appendChild(t.content.cloneNode(true));t.remove();})();`,
        }}
      />

      {/* Related links (hidden in print) */}
      <section className="zv-no-print mt-10">
        <div className="mb-5 flex items-end justify-between gap-4 border-b border-[#ecd8e1] pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#b08d9e]">Explore ZevPdf</p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-[#450425] sm:text-2xl">More on ZevPdf</h2>
            <p className="mt-1 text-sm text-gray-500">Beyond these results — prepare, apply and progress.</p>
          </div>
          <Link href="/results" className="hidden shrink-0 items-center gap-1 text-sm font-bold text-[#5c0632] hover:underline sm:inline-flex">
            All results <ArrowLeft className="h-4 w-4 rotate-180" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { href: '/results', icon: Trophy, title: 'All NECTA Results', desc: '2020–2026 by exam and year' },
            { href: '/results/standard-4', icon: GraduationCap, title: 'Standard 4 Browser', desc: 'SFNA by region and district' },
            { href: '/results/form-2', icon: GraduationCap, title: 'Form 2 Browser', desc: 'FTNA by region and district' },
            { href: '/tools', icon: Wrench, title: 'Free PDF Tools', desc: 'Merge, compress & convert — 33 tools' },
            { href: '/cv', icon: FileText, title: 'CV Suite', desc: 'CVs, letters, emails & checklists' },
            { href: '/schools', icon: School, title: 'Schools Directory', desc: 'Schools across Tanzania' },
            { href: '/jobs', icon: Briefcase, title: 'Daily Jobs', desc: 'Fresh vacancies, official portals' },
            { href: '/past-papers', icon: BookOpen, title: 'Past Papers', desc: 'NECTA papers with answers' },
          ].map(({ href, icon: Icon, title, desc }) => (
            <Link key={href} href={href} className="group flex items-center gap-3 rounded-xl border border-[#f0e2e9] bg-white px-4 py-3.5 transition hover:border-[#c8a45c] hover:shadow-sm">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fbf2f5] text-[#5c0632] ring-1 ring-[#ecd8e1] transition group-hover:bg-[#5c0632] group-hover:text-[#f3d9a4]">
                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <strong className="block text-sm font-bold leading-tight text-[#450425]">{title}</strong>
                <span className="mt-0.5 block text-xs leading-relaxed text-gray-500">{desc}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <script dangerouslySetInnerHTML={{ __html: `window.__ZV_PATH__=${JSON.stringify(rel)};window.__ZV_NAME__=${JSON.stringify(pdfName)};` }} />
      <script src="/js/viewer-download.js?v=3" defer />
    </div>
  );
}
