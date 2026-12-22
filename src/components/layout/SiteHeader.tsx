'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { Menu as MenuIcon, X as XIcon, LayoutDashboard, Search, ChevronDown } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useBranding } from '@/components/layout/Branding';
import { Logo } from '@/components/layout/Logo';
import logoHeader from '@/branding/logo-header.webp';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { LanguageSwitcher, useLang } from '@/components/layout/LanguageSwitcher';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

type NavLink = { name: string; href: string; key?: string };
type NavGroup = { id: string; label: string; key: string; items: NavLink[] };

const GROUPS: NavGroup[] = [
  {
    id: 'education', label: 'Education', key: 'nav.education',
    items: [
      { name: 'Schools in Tanzania', href: '/schools', key: 'nav.schools' },
      { name: 'NECTA Past Papers', href: '/past-papers', key: 'nav.papers' },
      { name: 'Study Notes', href: '/notes', key: 'nav.notes' },
      { name: 'TIE Books', href: '/books', key: 'nav.books' },
      { name: 'Book Analyses', href: '/books-analysis', key: 'nav.analysis' },
      { name: 'Study Guides', href: '/learn' },
      { name: 'School Rankings', href: '/schools/rankings' },
      { name: 'Compare Schools', href: '/schools/compare' },
    ],
  },
  {
    id: 'tools', label: 'PDF Tools', key: 'nav.tools',
    items: [
      { name: 'All PDF Tools (33)', href: '/tools' },
      { name: 'Merge PDF', href: '/tools/merge' },
      { name: 'Split PDF', href: '/tools/split' },
      { name: 'Compress PDF', href: '/tools/compress' },
      { name: 'PDF to Word', href: '/tools/pdf-to-word' },
      { name: 'Word to PDF', href: '/tools/word-to-pdf' },
      { name: 'JPG to PDF', href: '/tools/jpg-to-pdf' },
      { name: 'PDF to JPG', href: '/tools/pdf-to-jpg' },
      { name: 'PDF to Excel', href: '/tools/pdf-to-excel' },
      { name: 'Excel to PDF', href: '/tools/excel-to-pdf' },
      { name: 'Rotate PDF', href: '/tools/rotate-pdf' },
      { name: 'OCR PDF', href: '/tools/ocr-pdf' },
      { name: 'Sign PDF', href: '/tools/sign-pdf' },
      { name: 'Unlock PDF', href: '/tools/unlock-pdf' },
    ],
  },
  {
    id: 'results', label: 'Results', key: 'nav.results',
    items: [
      { name: 'NECTA Results 2025', href: '/results' },
      { name: 'Standard 4 (SFNA)', href: '/results/standard-4' },
      { name: 'Form 2 (FTNA)', href: '/results/form-2' },
      { name: 'CSEE / ACSEE School Results', href: '/schools/results' },
      { name: 'HESLB Loan Guidance', href: '/learn/jinsi-ya-kuangalia-hali-ya-mkopo-wa-heslb-olams' },
    ],
  },
  {
    id: 'careers', label: 'Careers', key: 'nav.careers',
    items: [
      { name: 'Daily Jobs', href: '/jobs', key: 'nav.jobs' },
      { name: 'CV Suite', href: '/cv' },
      { name: 'Formal Letters', href: '/cv/tz/letters' },
      { name: 'Application Emails', href: '/cv/tz/application-emails' },
      { name: 'Portal Checklists', href: '/cv/tz/checklists' },
    ],
  },
];

const navBtn = 'px-3 text-sm font-semibold text-[#3a2030] hover:text-[#5c0632] hover:bg-[#fbf2f5]';
const menuItemCls = 'cursor-pointer font-semibold text-[#3a2030] focus:bg-[#fbf2f5] focus:text-[#5c0632]';

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLang();

  const brand = useBranding();
  const logoSrc = brand.siteLogoLightUrl || brand.siteLogoUrl;
  const { data: session, isPending } = authClient.useSession();
  const isSignedIn = !isPending && Boolean(session?.user);

  const label = (item: { name: string; key?: string }) => (item.key ? t(item.key) : item.name);

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-[#ecd8e1] bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Logo */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="ZevPdf home">
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <Image src={logoHeader} alt={brand.siteName} width={140} height={36} priority className="h-7 w-auto object-contain sm:h-8" />
            ) : (
              <Logo />
            )}
          </Link>

          {/* Desktop grouped navigation */}
          <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
            {GROUPS.map((group) => (
              <DropdownMenu key={group.id}>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className={`${navBtn} gap-1`}>
                    {t(group.key)} <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="min-w-[230px] border-[#ecd8e1]">
                  {group.items.map((item) => (
                    <DropdownMenuItem key={item.href} asChild>
                      <Link href={item.href} className={menuItemCls}>
                        {label(item)}
                      </Link>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ))}
            <Button asChild variant="ghost" className={navBtn}>
              <Link href="/contact">{t('nav.contact')}</Link>
            </Button>
          </nav>

          {/* Right Actions */}
          <div className="hidden items-center gap-2 lg:flex">
            <Button asChild variant="ghost" size="icon" aria-label="Search" className="text-[#5c2a45] hover:bg-[#fbf2f5] hover:text-[#5c0632]">
              <Link href="/search"><Search className="h-5 w-5" /></Link>
            </Button>
            <LanguageSwitcher />
            {isSignedIn ? (
              <div className="flex items-center gap-2.5">
                <Button asChild className="bg-[#5c0632] font-bold hover:bg-[#450425]">
                  <Link href="/dashboard"><LayoutDashboard className="h-4 w-4" /> {t('auth.dashboard')}</Link>
                </Button>
                <AccountMenu />
              </div>
            ) : (
              <>
                <Button asChild variant="ghost" className="font-semibold text-[#3a2030] hover:bg-[#fbf2f5] hover:text-[#5c0632]">
                  <Link href="/sign-in">{t('auth.login')}</Link>
                </Button>
                <Button asChild className="bg-[#5c0632] font-bold shadow-sm hover:bg-[#450425]">
                  <Link href="/sign-up">{t('auth.signup')}</Link>
                </Button>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="text-[#5c0632] hover:bg-[#fbf2f5] lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            {mobileOpen ? <XIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
          </Button>
        </div>

        {/* Mobile Menu Panel — grouped */}
        {mobileOpen && (
          <div id="mobile-menu" className="animate-fade-in max-h-[80vh] overflow-y-auto border-t border-[#ecd8e1] bg-white lg:hidden" role="menu" aria-label="Mobile navigation menu">
            <div className="space-y-4 px-4 py-4">
              {GROUPS.map((group) => (
                <div key={group.id}>
                  <p className="px-3 pb-1 text-[11px] font-extrabold uppercase tracking-wide text-[#b08d9e]">
                    {t(group.key)}
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {group.items.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#3a2030] transition-colors hover:bg-[#fbf2f5] hover:text-[#5c0632]"
                        onClick={() => setMobileOpen(false)}
                        role="menuitem"
                      >
                        {label(item)}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}

              <div className="border-t border-[#ecd8e1] pt-3">
                <Link href="/contact" onClick={() => setMobileOpen(false)} role="menuitem"
                  className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#3a2030] hover:bg-[#fbf2f5]">
                  {t('nav.contact')}
                </Link>
                <Link href="/search" onClick={() => setMobileOpen(false)} role="menuitem"
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#3a2030] hover:bg-[#fbf2f5]">
                  <Search className="h-4 w-4" /> {t('nav.search')}
                </Link>
                <div className="mt-3 px-3"><LanguageSwitcher /></div>
              </div>

              <div className="border-t border-[#ecd8e1] pt-3">
                {isSignedIn ? (
                  <div className="space-y-2">
                    <Button asChild className="w-full bg-[#5c0632] font-bold hover:bg-[#450425]" onClick={() => setMobileOpen(false)}>
                      <Link href="/dashboard"><LayoutDashboard className="h-4 w-4" /> {t('auth.dashboard')}</Link>
                    </Button>
                    <div className="flex justify-center"><AccountMenu /></div>
                  </div>
                ) : (
                  <>
                    <Link href="/sign-in" onClick={() => setMobileOpen(false)} role="menuitem"
                      className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#3a2030] hover:bg-[#fbf2f5]">
                      {t('auth.login')}
                    </Link>
                    <Button asChild className="mt-2 w-full bg-[#5c0632] font-bold hover:bg-[#450425]" onClick={() => setMobileOpen(false)}>
                      <Link href="/sign-up">{t('auth.signup')}</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
