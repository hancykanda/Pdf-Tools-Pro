'use client';

import type { FC } from 'react';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, Search } from 'lucide-react';
import {
  MergePdfIcon, SplitPdfIcon, CompressPdfIcon, WordToPdfIcon, PdfToWordIcon,
  JpgToPdfIcon, PdfToJpgIcon, PowerPointToPdfIcon, ExcelToPdfIcon, HtmlToPdfIcon,
  PdfToPowerPointIcon, PdfToExcelIcon, RotatePdfIcon, PageNumbersIcon, WatermarkIcon,
  CropPdfIcon, EditPdfIcon, UnlockPdfIcon, ProtectPdfIcon, SignPdfIcon, RedactPdfIcon,
  ComparePdfIcon, OrganizePdfIcon, RepairPdfIcon, OcrPdfIcon, PdfToPdfaIcon,
  ScanToPdfIcon, SummarizePdfIcon, TranslatePdfIcon, PdfToMarkdownIcon,
  RemoveWatermarkIcon,
} from '@/components/ui/ToolCardIcons';

type Tool = { name: string; href: string; description: string; icon: FC<{ className?: string }> };
type Category = { id: string; name: string; note: string; tools: Tool[] };

const CATEGORIES: Category[] = [
  {
    id: 'organize', name: 'Organize', note: 'Merge, split, and arrange PDF pages',
    tools: [
      { name: 'Merge PDF', href: '/tools/merge', description: 'Combine multiple PDFs into one', icon: MergePdfIcon },
      { name: 'Split PDF', href: '/tools/split', description: 'Extract pages from PDFs', icon: SplitPdfIcon },
      { name: 'Organize PDF', href: '/tools/organize-pdf', description: 'Reorder, rotate, or delete pages', icon: OrganizePdfIcon },
      { name: 'Remove Pages', href: '/tools/remove-pages', description: 'Delete unwanted pages from a PDF', icon: OrganizePdfIcon },
      { name: 'Extract Pages', href: '/tools/extract-pages', description: 'Save selected pages as a new PDF', icon: SplitPdfIcon },
      { name: 'Compare PDF', href: '/tools/compare-pdf', description: 'Compare two PDF files', icon: ComparePdfIcon },
    ],
  },
  {
    id: 'optimize', name: 'Optimize', note: 'Compress, repair, and archive PDFs',
    tools: [
      { name: 'Compress PDF', href: '/tools/compress', description: 'Reduce PDF file size', icon: CompressPdfIcon },
      { name: 'Repair PDF', href: '/tools/repair-pdf', description: 'Fix corrupted PDF files', icon: RepairPdfIcon },
      { name: 'PDF to PDF/A', href: '/tools/pdf-to-pdfa', description: 'Convert to archival PDF format', icon: PdfToPdfaIcon },
    ],
  },
  {
    id: 'convert', name: 'Convert', note: 'Convert PDFs to and from popular formats',
    tools: [
      { name: 'Word to PDF', href: '/tools/word-to-pdf', description: 'Convert Word documents to PDF', icon: WordToPdfIcon },
      { name: 'PDF to Word', href: '/tools/pdf-to-word', description: 'Convert PDF to editable Word', icon: PdfToWordIcon },
      { name: 'JPG to PDF', href: '/tools/jpg-to-pdf', description: 'Convert images to PDF', icon: JpgToPdfIcon },
      { name: 'PDF to JPG', href: '/tools/pdf-to-jpg', description: 'Extract images from PDFs', icon: PdfToJpgIcon },
      { name: 'PowerPoint to PDF', href: '/tools/powerpoint-to-pdf', description: 'Convert PPT/PPTX to PDF', icon: PowerPointToPdfIcon },
      { name: 'PDF to PowerPoint', href: '/tools/pdf-to-powerpoint', description: 'Convert PDF to PPT/PPTX', icon: PdfToPowerPointIcon },
      { name: 'Excel to PDF', href: '/tools/excel-to-pdf', description: 'Convert XLS/XLSX to PDF', icon: ExcelToPdfIcon },
      { name: 'PDF to Excel', href: '/tools/pdf-to-excel', description: 'Extract PDF data to Excel', icon: PdfToExcelIcon },
      { name: 'HTML to PDF', href: '/tools/html-to-pdf', description: 'Convert webpages to PDF', icon: HtmlToPdfIcon },
      { name: 'Scan to PDF', href: '/tools/scan-to-pdf', description: 'Scan documents to PDF', icon: ScanToPdfIcon },
      { name: 'PDF to Markdown', href: '/tools/pdf-to-markdown', description: 'Convert PDF to Markdown', icon: PdfToMarkdownIcon },
      { name: 'OCR PDF', href: '/tools/ocr-pdf', description: 'Make scanned PDFs searchable', icon: OcrPdfIcon },
    ],
  },
  {
    id: 'edit', name: 'Edit', note: 'Edit, annotate, and enhance PDFs',
    tools: [
      { name: 'Rotate PDF', href: '/tools/rotate-pdf', description: 'Rotate PDF pages', icon: RotatePdfIcon },
      { name: 'Add Page Numbers', href: '/tools/page-numbers', description: 'Insert page numbers into PDFs', icon: PageNumbersIcon },
      { name: 'Watermark', href: '/tools/watermark', description: 'Add text or image watermark', icon: WatermarkIcon },
      { name: 'Crop PDF', href: '/tools/crop-pdf', description: 'Crop PDF margins', icon: CropPdfIcon },
      { name: 'Edit PDF', href: '/tools/edit-pdf', description: 'Add text, images, and shapes', icon: EditPdfIcon },
      { name: 'Remove Watermark', href: '/tools/remove-watermark', description: 'Strip logos and watermarks from files', icon: RemoveWatermarkIcon },
      { name: 'Redact PDF', href: '/tools/redact-pdf', description: 'Permanently remove sensitive text', icon: RedactPdfIcon },
      { name: 'Sign PDF', href: '/tools/sign-pdf', description: 'Add digital signatures', icon: SignPdfIcon },
    ],
  },
  {
    id: 'security', name: 'Security & AI', note: 'Protect, unlock, summarize, and translate',
    tools: [
      { name: 'Unlock PDF', href: '/tools/unlock-pdf', description: 'Remove PDF password protection', icon: UnlockPdfIcon },
      { name: 'Protect PDF', href: '/tools/protect-pdf', description: 'Encrypt PDF with password', icon: ProtectPdfIcon },
      { name: 'AI Summarizer', href: '/tools/summarize-pdf', description: 'Summarize PDF content with AI', icon: SummarizePdfIcon },
      { name: 'Translate PDF', href: '/tools/translate-pdf', description: 'Translate PDF with AI', icon: TranslatePdfIcon },
    ],
  },
];

const TOTAL = CATEGORIES.reduce((n, c) => n + c.tools.length, 0);

export function ToolsDirectory() {
  const [q, setQ] = useState('');
  const [active, setActive] = useState('all');
  const term = q.trim().toLowerCase();

  const visible = useMemo(() => CATEGORIES
    .filter((c) => active === 'all' || c.id === active)
    .map((c) => ({
      ...c,
      tools: c.tools.filter((t) => !term || `${t.name} ${t.description}`.toLowerCase().includes(term)),
    }))
    .filter((c) => c.tools.length > 0), [q, active]);

  const count = visible.reduce((n, c) => n + c.tools.length, 0);

  return (
    <div className="min-h-screen bg-[#F8F9FA]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {/* Hero */}
        <div className="text-center mb-8">
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-[#450425] mb-3">
            Free PDF Tools
          </h1>
          <p className="text-gray-500 max-w-2xl mx-auto text-sm sm:text-base">
            {TOTAL} free tools for students and teachers. Files are used only for the task you request and are not kept afterwards.
            Guests have a daily download allowance.
          </p>
        </div>

        {/* Search + category chips */}
        <div className="mx-auto max-w-3xl mb-10 space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#b08d9e]" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Find a tool, e.g. PDF to Word, compress, merge…"
              aria-label="Search PDF tools"
              className="w-full rounded-xl border border-[#dcc3cf] bg-white py-3 pl-11 pr-4 text-sm text-[#2a0a1a] shadow-sm focus:border-[#5c0632] focus:outline-none focus:ring-2 focus:ring-[#5c0632]/15"
            />
          </div>
          <nav aria-label="Tool categories" className="flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => setActive('all')}
              className={`inline-flex min-h-[40px] items-center rounded-full px-3.5 py-2 text-xs font-semibold transition ${active === 'all' ? 'bg-[#5c0632] text-white' : 'bg-white border border-[#ecd8e1] text-[#5c0632] hover:border-[#c8a45c]'}`}
            >
              All ({TOTAL})
            </button>
            {CATEGORIES.map((c) => (
              <a
                key={c.id}
                href={`#${c.id}`}
                onClick={() => setActive(c.id)}
                className={`inline-flex min-h-[40px] items-center rounded-full px-3.5 py-2 text-xs font-semibold transition ${active === c.id ? 'bg-[#5c0632] text-white' : 'bg-white border border-[#ecd8e1] text-[#5c0632] hover:border-[#c8a45c]'}`}
              >
                {c.name} ({c.tools.length})
              </a>
            ))}
          </nav>
          {term && <p className="text-center text-xs text-gray-500">{count} tool{count === 1 ? '' : 's'} matching “{q}”</p>}
        </div>

        {/* Category grids: 2 columns on mobile, 4 on desktop */}
        {visible.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#dcc3cf] bg-white p-12 text-center text-sm text-gray-500">
            No tools match “{q}”. Try “merge”, “compress”, or “convert”.
          </p>
        ) : (
          <div className="space-y-12">
            {visible.map((category) => (
              <section key={category.id} id={category.id} className="scroll-mt-24">
                <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2 border-b-2 border-[#c8a45c]/60 pb-3">
                  <div>
                    <h2 className="font-display font-bold text-xl sm:text-2xl text-[#450425]">
                      {category.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500">{category.note}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#8a6b7b]">{category.tools.length} tools</span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  {category.tools.map((tool) => (
                    <Link
                      key={tool.name}
                      href={tool.href}
                      className="group flex flex-col justify-between rounded-xl border border-[#ecd8e1] bg-white p-3.5 sm:p-5 transition-all duration-200 hover:border-[#c8a45c] hover:shadow-md"
                    >
                      <div>
                        <div className="mb-3 flex items-center justify-between">
                          <tool.icon className="h-9 w-9 sm:h-10 sm:w-10" />
                          <ArrowUpRight className="h-4 w-4 text-[#b08d9e] opacity-0 transition group-hover:opacity-100" />
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-[#450425] leading-snug mb-1">
                          {tool.name}
                        </h3>
                        <p className="text-xs sm:text-sm text-gray-500 leading-snug line-clamp-2">
                          {tool.description}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
