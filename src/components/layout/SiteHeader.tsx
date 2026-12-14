'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

import { Menu as MenuIcon, X as XIcon, LayoutDashboard, Search, ChevronDown } from 'lucide-react';
import { authClient } from "@/lib/auth-client";
import { useBranding } from '@/components/layout/Branding';
import { Logo } from '@/components/layout/Logo';
import logoHeader from '@/branding/logo-header.webp';
import { UserButton } from "@daveyplate/better-auth-ui";

const navBefore = [
  { name: 'PDF Tools', href: '/tools' },
  { name: 'Past Papers', href: '/past-papers' },
  { name: 'Notes', href: '/notes' },
];
const booksMenu = [
  { name: 'Books', href: '/books' },
  { name: 'Books Analysis', href: '/books-analysis' },
];
const navAfter = [
  { name: 'Schools', href: '/schools' },
  { name: 'Contact', href: '/contact' },
];
const allMobileLinks = [...navBefore, ...booksMenu, ...navAfter];

const linkCls = 'px-3 py-2 text-sm font-medium text-white/85 hover:text-[#e7cfa8] transition-colors rounded-lg hover:bg-white/5';

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const brand = useBranding();
  const logoSrc = brand.siteLogoLightUrl || brand.siteLogoUrl;
  const { data: session, isPending } = authClient.useSession();
  const isSignedIn = !isPending && Boolean(session?.user);

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#5c0632] text-white border-b-2 border-[#c8a45c]/60 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0" aria-label="ZevPdf home">
            {logoSrc ? (
              <span className="rounded-lg bg-white px-2 py-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <Image src={logoHeader} alt={brand.siteName} width={140} height={36} priority className="h-7 sm:h-8 w-auto object-contain" />
              </span>
            ) : (
              <Logo onDark textClassName="text-xl sm:text-2xl" />
            )}
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navBefore.map((link) => (
              <Link key={link.name} href={link.href} className={linkCls}>
                {link.name}
              </Link>
            ))}

            {/* Books dropdown */}
            <div className="relative group">
              <Link href="/books" className={`inline-flex items-center gap-1 ${linkCls}`} aria-haspopup="true">
                Books <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:rotate-180" />
              </Link>
              <div className="invisible absolute left-0 top-full z-50 min-w-[190px] translate-y-1 rounded-xl border border-[#ecd8e1] bg-white p-1.5 opacity-0 shadow-xl transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                {booksMenu.map((link) => (
                  <Link
                    key={link.name}
                    href={link.href}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-[#2a0a1a] hover:bg-[#fbf2f5] hover:text-[#5c0632]"
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>

            {navAfter.map((link) => (
              <Link key={link.name} href={link.href} className={linkCls}>
                {link.name}
              </Link>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="hidden lg:flex items-center gap-3">
            <Link href="/search" aria-label="Search" title="Search"
              className="p-2 text-white/80 hover:text-[#e7cfa8] hover:bg-white/5 rounded-lg transition-colors">
              <Search className="w-5 h-5" />
            </Link>
            {isSignedIn ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#c8a45c] text-[#2a0a1a] text-sm font-bold rounded-lg hover:bg-[#d8b878] transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
                <UserButton />
              </div>
            ) : (
              <>
                <Link href="/sign-in" className="text-sm font-medium text-white/85 hover:text-[#e7cfa8] transition-colors">
                  Log in
                </Link>
                <Link
                  href="/sign-up"
                  className="px-4 py-2 bg-[#c8a45c] text-[#2a0a1a] text-sm font-bold rounded-lg hover:bg-[#d8b878] transition-colors"
                >
                  Sign up free
                </Link>
              </>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 text-white/85 hover:text-white hover:bg-white/10 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#c8a45c]"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
          >
            {mobileOpen ? <XIcon className="w-6 h-6" /> : <MenuIcon className="w-6 h-6" />}
          </button>
        </div>

        {/* Mobile Menu Panel */}
        {mobileOpen && (
          <div
            id="mobile-menu"
            className="lg:hidden bg-[#5c0632] border-t border-white/10 animate-fade-in"
            role="menu"
            aria-label="Mobile navigation menu"
          >
            <div className="px-4 py-4 space-y-1">
              {allMobileLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="block px-3 py-2 text-sm font-medium text-white/90 rounded-lg hover:bg-white/10 hover:text-[#e7cfa8] transition-colors"
                  onClick={() => setMobileOpen(false)}
                  role="menuitem"
                >
                  {link.name}
                </Link>
              ))}

              <Link href="/search" onClick={() => setMobileOpen(false)} role="menuitem"
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-white/90 rounded-lg hover:bg-white/10 hover:text-[#e7cfa8]">
                <Search className="w-4 h-4" /> Search
              </Link>

              <div className="my-3 border-t border-white/10" />

              {isSignedIn ? (
                <div className="space-y-2">
                  <Link
                    href="/dashboard"
                    className="flex items-center justify-center gap-1.5 w-full px-4 py-2.5 bg-[#c8a45c] text-[#2a0a1a] text-sm font-bold rounded-lg hover:bg-[#d8b878] transition-colors mt-2"
                    onClick={() => setMobileOpen(false)}
                    role="menuitem"
                  >
                    <LayoutDashboard className="w-4 h-4" />
                    Dashboard
                  </Link>
                  <div className="flex justify-center">
                    <UserButton />
                  </div>
                </div>
              ) : (
                <>
                  <Link
                    href="/sign-in"
                    className="block px-3 py-2 text-sm font-medium text-white/90 rounded-lg hover:bg-white/10 hover:text-[#e7cfa8] transition-colors"
                    onClick={() => setMobileOpen(false)}
                    role="menuitem"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/sign-up"
                    className="block w-full text-center px-4 py-2.5 bg-[#c8a45c] text-[#2a0a1a] text-sm font-bold rounded-lg hover:bg-[#d8b878] transition-colors mt-2"
                    onClick={() => setMobileOpen(false)}
                    role="menuitem"
                  >
                    Sign up free
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}