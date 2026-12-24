import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Home } from 'lucide-react';
import { PrintButton } from './PrintButton';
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

async function readResult(rel: string): Promise<ParsedResult | null> {
  if (!/\.(htm|html)$/i.test(rel)) return null;
  const html = await fetchResultHtml(rel);
  if (!html) return null;

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? titleMatch[1].replace(/\s+/g, ' ').trim() : 'NECTA Exam Results';
  const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n');
  const bodyTag = html.match(/<body[^>]*>/i)?.[0] || '<body>';
  const attrs = parseAttrs(bodyTag);
  let bodyInner = html
    .replace(/[\s\S]*?<body[^>]*>/i, '')
    .replace(/<\/body>[\s\S]*$/i, '');
  // Tag compact summary tables (viewer-only class; HTM on disk untouched) so
  // the wide-table rules below do not stretch them.
  bodyInner = bodyInner.replace(/<table\b[^>]*>/gi, (tag, offset: number) => {
    const head = bodyInner.slice(offset, offset + 900);
    return /MADARAJA YA UFAULU|DIVISION PERFORMANCE SUMMARY/i.test(head)
      ? tag.replace(/<table/i, '<table class="zv-summary-table"')
      : tag;
  });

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

  const shadowContent = `<template shadowrootmode="open"><style>${parsed.styles}
:host{display:block}
.zv-result-doc{background:${parsed.bgColor};color:${parsed.textColor};padding:14px 16px;min-width:0;zoom:.84}
.zv-result-doc table{min-width:640px}
.zv-result-doc table:has(tbody td:nth-child(5)){min-width:900px}
.zv-result-doc table:has(tbody td:nth-child(5)) td:last-child{min-width:450px}
.zv-result-doc td,.zv-result-doc th{padding:4px 6px;vertical-align:middle}
.zv-result-doc table.zv-summary-table{min-width:0 !important;width:auto !important}
.zv-result-doc table.zv-summary-table td:last-child{min-width:0 !important}
@media (max-width:640px){.zv-result-doc{padding:8px}}
@media print{@media print{.zv-result-doc table{min-width:0 !important;width:100% !important}.zv-result-doc table td:last-child{min-width:0 !important}}}
.zv-result-doc a{color:${parsed.linkColor}}
.zv-result-doc a:visited{color:${parsed.vlinkColor}}
</style><div class="zv-result-doc">${parsed.bodyInner}</div></template>`;

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl px-2 py-4 sm:px-6 sm:py-5 lg:px-8">
      <style>{`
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
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#dcc3cf] bg-white px-4 py-2 text-sm font-semibold text-[#3a2030] transition hover:border-[#c8a45c] hover:bg-[#fbf2f5]"
          >
            <Home className="h-4 w-4" aria-hidden="true" /> Home
          </Link>
        </div>
        <PrintButton />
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
      <section className="zv-no-print mt-8 rounded-2xl border border-[#ecd8e1] bg-white p-5 shadow-sm">
        <h2 className="font-display text-lg font-extrabold text-[#450425]">More on ZevPdf</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            ['/results', 'All NECTA Results 2020–2026'],
            ['/results/standard-4', 'Standard 4 Results Browser'],
            ['/results/form-2', 'Form 2 Results Browser'],
            ['/tools', 'Free PDF Tools'],
            ['/cv', 'CV Suite'],
            ['/schools', 'Schools Directory'],
            ['/jobs', 'Daily Jobs'],
            ['/past-papers', 'Past Papers'],
          ].map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-10 items-center rounded-full border border-[#dcc3cf] bg-[#fdf9fb] px-4 py-2 text-sm font-semibold text-[#5c0632] transition hover:border-[#c8a45c] hover:bg-[#fbf2f5]"
            >
              {label}
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
