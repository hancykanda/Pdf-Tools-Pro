'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { GraduationCap, Menu, X } from 'lucide-react';
import { useState } from 'react';

const links = [
  { href: '/schools', label: 'Home' },
  { href: '/schools/secondary', label: 'Find a School' },
  { href: '/schools#categories', label: 'Browse by Category' },
  { href: 'https://zevpdf.com/past-papers', label: 'Past Papers' },
  { href: 'https://zevpdf.com/notes', label: 'Study Notes' },
];

export function SchoolsHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link href="/schools" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0f6b46] text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-extrabold text-slate-900">
              ZevPdf <span className="text-[#0f6b46]">Schools</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Schools navigation">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={`text-sm font-medium transition-colors ${pathname === l.href ? 'text-[#0f6b46]' : 'text-slate-600 hover:text-[#0f6b46]'}`}
              >
                {l.label}
              </Link>
            ))}
          </nav>

          <Link href="https://zevpdf.com/tools" className="hidden sm:inline-flex items-center gap-2 rounded-lg bg-[#0f6b46] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0b5436]">
            Free PDF Tools
          </Link>

          <button className="md:hidden p-2 text-slate-700" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav className="md:hidden border-t border-slate-100 py-3 space-y-2" aria-label="Mobile schools navigation">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="block text-sm text-slate-700 py-1" onClick={() => setOpen(false)}>{l.label}</Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
