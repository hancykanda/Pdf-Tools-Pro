'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Sparkles, FileStack, FileText, Lock, ArrowUp } from 'lucide-react';
import { useBranding } from '@/components/layout/Branding';
import { Logo } from '@/components/layout/Logo';
import logoFooter from '@/branding/logo-footer.webp';

const tools = [
  { name: 'Merge PDF', href: '/tools/merge' },
  { name: 'Split PDF', href: '/tools/split' },
  { name: 'Compress PDF', href: '/tools/compress' },
  { name: 'Word to PDF', href: '/tools/word-to-pdf' },
  { name: 'PDF to Word', href: '/tools/pdf-to-word' },
  { name: 'JPG to PDF', href: '/tools/jpg-to-pdf' },
  { name: 'PDF to JPG', href: '/tools/pdf-to-jpg' },
  { name: 'PowerPoint to PDF', href: '/tools/powerpoint-to-pdf' },
  { name: 'Excel to PDF', href: '/tools/excel-to-pdf' },
  { name: 'HTML to PDF', href: '/tools/html-to-pdf' },
  { name: 'PDF to PowerPoint', href: '/tools/pdf-to-powerpoint' },
  { name: 'PDF to Excel', href: '/tools/pdf-to-excel' },
  { name: 'Rotate PDF', href: '/tools/rotate-pdf' },
  { name: 'Add Page Numbers', href: '/tools/page-numbers' },
  { name: 'Watermark', href: '/tools/watermark' },
  { name: 'Crop PDF', href: '/tools/crop-pdf' },
  { name: 'Edit PDF', href: '/tools/edit-pdf' },
  { name: 'Remove Watermark', href: '/tools/remove-watermark' },
  { name: 'Unlock PDF', href: '/tools/unlock-pdf' },
  { name: 'Protect PDF', href: '/tools/protect-pdf' },
  { name: 'Sign PDF', href: '/tools/sign-pdf' },
  { name: 'Redact PDF', href: '/tools/redact-pdf' },
  { name: 'Compare PDF', href: '/tools/compare-pdf' },
  { name: 'Organize PDF', href: '/tools/organize-pdf' },
  { name: 'Remove Pages', href: '/tools/remove-pages' },
  { name: 'Extract Pages', href: '/tools/extract-pages' },
  { name: 'Repair PDF', href: '/tools/repair-pdf' },
  { name: 'OCR PDF', href: '/tools/ocr-pdf' },
  { name: 'PDF to PDF/A', href: '/tools/pdf-to-pdfa' },
  { name: 'Scan to PDF', href: '/tools/scan-to-pdf' },
  { name: 'AI Summarizer', href: '/tools/summarize-pdf' },
  { name: 'Translate PDF', href: '/tools/translate-pdf' },
  { name: 'PDF to Markdown', href: '/tools/pdf-to-markdown' },
];

const otherLinks = [
  { name: 'Past Papers', href: '/past-papers' },
  { name: 'Notes', href: '/notes' },
  { name: 'Books', href: '/books' },
  { name: 'Books Analysis', href: '/books-analysis' },
  { name: 'Schools Directory', href: '/schools' },
  { name: 'About Us', href: '/about' },
  { name: 'Contact Us', href: '/contact' },
  { name: 'FAQ & Help', href: '/faq' },
  { name: 'Blog', href: '/blog' },
  { name: 'Privacy Policy', href: '/privacy' },
  { name: 'Terms of Service', href: '/terms' },
  { name: 'Cookie Policy', href: '/cookies' },
  { name: 'Disclaimer', href: '/disclaimer' },
];

export function SiteFooter() {
  const brand = useBranding();
  const logoSrc = brand.siteLogoDarkUrl || brand.siteLogoUrl;
  const accent = brand.sitePrimaryColor || '#15803d';
  const year = new Date().getFullYear();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 relative overflow-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-brand-red to-brand-orange" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-slate-800/80">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-5">
             <Link href="/" className="flex items-center gap-2.5 group text-left">
               {logoSrc ? (
                 // eslint-disable-next-line @next/next/no-img-element
                 <Image src={logoFooter} alt={brand.siteName} width={160} height={40} className="h-10 w-auto object-contain" />
               ) : (
                 <Logo onDark textClassName="text-2xl" />
               )}
             </Link>
            <p className="text-xs text-slate-400 max-w-sm leading-relaxed font-sans">
              Professional PDF tools for everyone. Free tools for daily use, premium AI-powered workspace for educators.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-1.5 bg-slate-900 border border-slate-800 rounded-full px-3 py-1 text-[11px] font-medium text-amber-400">
                <Sparkles className="w-3 h-3 text-amber-400" />
                <span>Document Engine</span>
              </div>
            </div>
          </div>

          {/* Popular Tools */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <FileStack className="w-3.5 h-3.5" style={{ color: accent }} />
              <span>Popular Tools</span>
            </p>
            <ul className="space-y-2 text-xs font-sans">
              {tools.slice(0, 5).map((tool) => (
                <li key={tool.name}>
                  <Link href={tool.href} className="hover:text-brand-red text-slate-400 transition-colors">
                    {tool.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Converters & Security */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-emerald-500" />
              <span>Converters & Security</span>
            </p>
            <ul className="space-y-2 text-xs font-sans">
              <li><Link href="/tools/word-to-pdf" className="hover:text-emerald-400 text-slate-400 transition-colors">Word to PDF</Link></li>
              <li><Link href="/tools/pdf-to-word" className="hover:text-emerald-400 text-slate-400 transition-colors">PDF to Word</Link></li>
              <li><Link href="/tools/jpg-to-pdf" className="hover:text-emerald-400 text-slate-400 transition-colors">JPG to PDF</Link></li>
              <li><Link href="/tools/pdf-to-jpg" className="hover:text-emerald-400 text-slate-400 transition-colors">PDF to JPG</Link></li>
              <li><Link href="/tools/compress" className="hover:text-emerald-400 text-slate-400 transition-colors">Compress PDF</Link></li>
            </ul>
          </div>

          {/* Other Links */}
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Other Links</span>
            </p>
            <ul className="space-y-2 text-xs font-sans">
              {otherLinks.map((link) => (
                <li key={link.name}>
                  <Link href={link.href} className="hover:text-indigo-400 text-slate-400 transition-colors">
                    {link.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 font-sans">
          <div className="flex items-center gap-3">
            <span>© {year} {brand.siteName}. All rights reserved.</span>
            <span className="hidden sm:inline text-slate-700">•</span>
            <span className="hidden sm:inline text-slate-400">Crafted for Educators & Professionals</span>
          </div>

          <div />
        </div>
      </div>
    </footer>
    {showTop && (
      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll back to top"
        title="Back to top"
        className="fixed bottom-5 right-5 z-50 p-3 rounded-full bg-[#1b5e20] text-white shadow-lg hover:bg-[#144816] transition-colors"
      >
        <ArrowUp className="w-5 h-5" />
      </button>
    )}
    </>
  );
}
