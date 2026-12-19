/**
 * One-off repair: earlier sanitizeHtml stripped href from links, so published
 * articles had no internal links. This adds a relevant "Related on ZevPdf"
 * paragraph (tool page + topical hub) to any article that has none.
 */
import { prisma, log } from './lib';

const TOOL_HINTS: [RegExp, string, string][] = [
  [/compress pdf|reduce pdf|100kb|shrink pdf/i, '/tools/compress', 'Compress PDF'],
  [/translate pdf/i, '/tools/translate-pdf', 'Translate PDF'],
  [/summari[sz]e pdf/i, '/tools/summarize-pdf', 'Summarize PDF'],
  [/pdf to word|pdf to docx/i, '/tools/pdf-to-word', 'PDF to Word converter'],
  [/word to pdf|docx? to pdf/i, '/tools/word-to-pdf', 'Word to PDF converter'],
  [/pdf to jpe?g|pdf to image/i, '/tools/pdf-to-jpg', 'PDF to JPG converter'],
  [/jpe?g to pdf|png to pdf|image to pdf/i, '/tools/jpg-to-pdf', 'JPG to PDF converter'],
  [/pdf to excel/i, '/tools/pdf-to-excel', 'PDF to Excel converter'],
  [/excel to pdf/i, '/tools/excel-to-pdf', 'Excel to PDF converter'],
  [/pdf to powerpoint/i, '/tools/pdf-to-powerpoint', 'PDF to PowerPoint converter'],
  [/powerpoint to pdf/i, '/tools/powerpoint-to-pdf', 'PowerPoint to PDF converter'],
  [/merge pdf|combine pdf/i, '/tools/merge', 'Merge PDF'],
  [/split pdf/i, '/tools/split', 'Split PDF'],
  [/rotate pdf/i, '/tools/rotate-pdf', 'Rotate PDF'],
  [/unlock pdf|remove pdf password/i, '/tools/unlock-pdf', 'Unlock PDF'],
  [/protect pdf/i, '/tools/protect-pdf', 'Protect PDF'],
  [/sign pdf/i, '/tools/sign-pdf', 'Sign PDF'],
  [/ocr pdf|scanned pdf/i, '/tools/ocr-pdf', 'OCR PDF'],
  [/edit pdf|pdf editor/i, '/tools/edit-pdf', 'Edit PDF'],
  [/watermark/i, '/tools/watermark', 'Watermark PDF'],
  [/page numbers/i, '/tools/page-numbers', 'Add page numbers'],
  [/crop pdf/i, '/tools/crop-pdf', 'Crop PDF'],
  [/redact/i, '/tools/redact-pdf', 'Redact PDF'],
  [/compare pdf/i, '/tools/compare-pdf', 'Compare PDF'],
  [/repair pdf|corrupt pdf/i, '/tools/repair-pdf', 'Repair PDF'],
  [/html to pdf/i, '/tools/html-to-pdf', 'HTML to PDF'],
  [/pdf to markdown/i, '/tools/pdf-to-markdown', 'PDF to Markdown'],
  [/pdfa|pdf\/a/i, '/tools/pdf-to-pdfa', 'PDF to PDF/A'],
  [/scan to pdf/i, '/tools/scan-to-pdf', 'Scan to PDF'],
];

function linksFor(term: string): [string, string][] {
  const out: [string, string][] = [];
  const t = term.toLowerCase();
  for (const [re, path, label] of TOOL_HINTS) {
    if (re.test(t)) { out.push([path, label]); break; }
  }
  if (/past paper|exam|necta|psle|mtihani|form (one|two|three|four|five|six|\d)|standard (seven|\d)/.test(t)) {
    out.push(['/past-papers', 'NECTA past papers']);
  }
  if (/note|notes|revision|biology|mathematics|physics|chemistry|geography|history|civics|kiswahili|english/.test(t)) {
    out.push(['/notes', 'study notes']);
  }
  if (/school|results|secondary|primary|shule|boarding/.test(t)) {
    out.push(['/schools', 'Tanzania schools directory']);
  }
  if (out.length === 0) out.push(['/tools', 'free PDF tools']);
  if (!out.some(([p]) => p === '/tools') && out.length < 2) out.push(['/tools', 'free PDF tools']);
  return out.slice(0, 3);
}

export async function relink(): Promise<{ fixed: number; skipped: number }> {
  const arts = await prisma.seoArticle.findMany({
    where: { status: 'PUBLISHED' },
    select: { id: true, slug: true, primaryKeyword: true, title: true, body: true },
  });
  let fixed = 0, skipped = 0;
  for (const a of arts) {
    if (a.body.includes('href=')) { skipped++; continue; }
    // strip the empty anchors left behind by the old sanitiser (keep the text)
    let body = a.body.replace(/<a>([\s\S]*?)<\/a>/gi, '$1');
    const links = linksFor(`${a.primaryKeyword} ${a.title}`);
    const html = links.map(([p, l]) => `<a href="${p}">${l}</a>`).join(', ');
    body += `\n<p><strong>Related on ZevPdf:</strong> ${html}.</p>`;
    await prisma.seoArticle.update({ where: { id: a.id }, data: { body } });
    fixed++;
    log('relinked', a.slug);
  }
  return { fixed, skipped };
}

if (process.argv[1]?.includes('relink')) {
  relink()
    .then(async (r) => { log(`relink done: fixed ${r.fixed}, skipped ${r.skipped}`); await prisma.$disconnect(); })
    .catch(async (e) => { log('relink fatal', e); await prisma.$disconnect(); process.exit(1); });
}
