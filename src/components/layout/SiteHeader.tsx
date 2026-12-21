'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { Menu as MenuIcon, X as XIcon, LayoutDashboard, Search, ChevronDown } from 'lucide-react';
import { authClient } from "@/lib/auth-client";
import { useBranding } from '@/components/layout/Branding';
import { Logo } from '@/components/layout/Logo';
import logoHeader from '@/branding/logo-header.webp';
import { AccountMenu } from "@/components/layout/AccountMenu";
import { LanguageSwitcher, useLang } from "@/components/layout/LanguageSwitcher";

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';

const navBefore = [
  { name: 'PDF Tools', key: 'nav.tools', href: '/tools' },
  { name: 'Past Papers', key: 'nav.papers', href: '/past-papers' },
  { name: 'Notes', key: 'nav.notes', href: '/notes' },
];
const booksMenu = [
  { name: 'Books', key: 'nav.books', href: '/books' },
  { name: 'Books Analysis', key: 'nav.analysis', href: '/books-analysis' },
];
const navAfter = [
  { name: 'Schools', key: 'nav.schools', href: '/schools' },
  { name: 'Contact', key: 'nav.contact', href: '/contact' },
  { name: 'Jobs', key: 'nav.jobs', href: '/jobs' },
];
const allMobileLinks = [...navBefore, ...booksMenu, ...navAfter];

const navBtn = 'px-3 text-sm font-semibold text-[#3a2030] hover:text-[#5c0632] hover:bg-[#fbf2f5]';

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { t } = useLang();

  const brand = useBranding();
  const logoSrc = brand.siteLogoLightUrl || brand.siteLogoUrl;
  const { data: session, isPending } = authClient.useSession();
  const isSignedIn = !isPending && Boolean(session?.user);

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

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-0.5 lg:flex">
            {navBefore.map((link) => (
              <Button key={link.name} asChild variant="ghost" className={navBtn}>
                <Link href={link.href}>{t(link.key ?? '')}</Link>
              </Button>
            ))}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className={`${navBtn} gap-1`}>
                  {t('nav.books')} <ChevronDown className="h-3.5 w-3.5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="min-w-[190px] border-[#ecd8e1]">
                {booksMenu.map((link) => (
                  <DropdownMenuItem key={link.name} asChild>
                    <Link href={link.href} className="cursor-pointer font-semibold text-[#3a2030] focus:bg-[#fbf2f5] focus:text-[#5c0632]">
                      {link.name}
                    </Link>
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {navAfter.map((link) => (
              <Button key={link.name} asChild variant="ghost" className={navBtn}>
                <Link href={link.href}>{t(link.key ?? '')}</Link>
              </Button>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="hidden items-center gap-2 lg:flex">
            <Button asChild variant="ghost" size="icon" aria-label="Search" className="text-[#5c2a45] hover:bg-[#fbf2f5] hover:text-[#5c0632]">
              <Link href="/search"><Search className="h-5 w-5" /></Link>
            </Button>
            <LanguageSwitcher compact />
            <Button asChild variant="ghost" size="icon" aria-label="Search" className="hidden">
            </Button>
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

        {/* Mobile Menu Panel */}
        {mobileOpen && (
          <div id="mobile-menu" className="animate-fade-in border-t border-[#ecd8e1] bg-white lg:hidden" role="menu" aria-label="Mobile navigation menu">
            <div className="space-y-1 px-4 py-4">
              {allMobileLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#3a2030] transition-colors hover:bg-[#fbf2f5] hover:text-[#5c0632]"
                  onClick={() => setMobileOpen(false)}
                  role="menuitem"
                >
                  {link.name}
                </Link>
              ))}

              <Link href="/search" onClick={() => setMobileOpen(false)} role="menuitem"
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#3a2030] hover:bg-[#fbf2f5] hover:text-[#5c0632]">
                <Search className="h-4 w-4" /> Search
              </Link>

              <div className="my-3 border-t border-[#ecd8e1]" />

              {isSignedIn ? (
                <div className="space-y-2">
                  <Button asChild className="mt-2 w-full bg-[#5c0632] font-bold hover:bg-[#450425]" onClick={() => setMobileOpen(false)}>
                    <Link href="/dashboard"><LayoutDashboard className="h-4 w-4" /> {t('auth.dashboard')}</Link>
                  </Button>
                  <div className="flex justify-center"><AccountMenu /></div>
                </div>
              ) : (
                <>
                  <Link
                    href="/sign-in"
                    className="block rounded-lg px-3 py-2 text-sm font-semibold text-[#3a2030] transition-colors hover:bg-[#fbf2f5] hover:text-[#5c0632]"
                    onClick={() => setMobileOpen(false)}
                    role="menuitem"
                  >
                    Log in
                  </Link>
                  <Button asChild className="mt-2 w-full bg-[#5c0632] font-bold hover:bg-[#450425]" onClick={() => setMobileOpen(false)}>
                    <Link href="/sign-up">{t('auth.signup')}</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}