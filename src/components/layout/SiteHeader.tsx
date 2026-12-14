'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
// Import Lucide icons directly to avoid module issues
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

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const brand = useBranding();
  const logoSrc = brand.siteLogoLightUrl || brand.siteLogoUrl;
  const { data: session, isPending } = authClient.useSession();
  const isSignedIn = !isPending && Boolean(session?.user);

  return (
    <>
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            {logoSrc ? (
              // eslint-disable-next-line @next/next/no-img-element
              <Image src={logoHeader} alt={brand.siteName} width={140} height={36} priority className="h-7 sm:h-9 w-auto object-contain" />
            ) : (
              <Logo />
            )}
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1">
            {navBefore.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-brand-red transition-colors rounded-lg hover:bg-brand-red/5"
              >
                {link.name}
              </Link>
            ))}

            {/* Books dropdown */}
            <div className="relative group">
              <Link
                href="/books"
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-gray-700 hover:text-brand-red transition-colors rounded-lg hover:bg-brand-red/5"
                aria-haspopup="true"
              >
                Books <ChevronDown className="h-3.5 w-3.5 transition-transform group-hover:rotate-180" />
              </Link>
              <div className="invisible absolute left-0 top-full z-50 min-w-[190px] translate-y-1 rounded-xl border border-gray-100 bg-white p-1.5 opacity-0 shadow-lg transition-all group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                {booksMenu.map((link) => (
                  <Link
                    key={link.name}
                    href={link.href}
                    className="block rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-brand-red/5 hover:text-brand-red"
                  >
                    {link.name}
                  </Link>
                ))}
              </div>
            </div>

            {navAfter.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="px-3 py-2 text-sm font-medium text-gray-700 hover:text-brand-red transition-colors rounded-lg hover:bg-brand-red/5"
              >
                {link.name}
              </Link>
            ))}
          </nav>

          {/* Right Actions */}
          <div className="hidden lg:flex items-center gap-3">
            <Link href="/search" aria-label="Search" title="Search"
              className="p-2 text-gray-500 hover:text-brand-red hover:bg-brand-red/5 rounded-lg transition-colors">
              <Search className="w-5 h-5" />
            </Link>
            {isSignedIn ? (
              <div className="flex items-center gap-3">
                <Link
                  href="/dashboard"
                  className="flex items-center gap-1.5 px-4 py-2 bg-brand-red text-white text-sm font-semibold rounded-lg hover:bg-brand-red/90 transition-colors"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard
                </Link>
                <UserButton />
              </div>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="text-sm font-medium text-gray-700 hover:text-brand-red transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/sign-up"
                  className="px-4 py-2 bg-brand-red text-white text-sm font-semibold rounded-lg hover:bg-brand-red/90 transition-colors"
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
            className="lg:hidden p-2 text-gray-500 hover:text-brand-red hover:bg-brand-red/5 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-brand-red focus:ring-opacity-50"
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
            className="lg:hidden bg-white border-t border-gray-100 animate-fade-in"
            role="menu"
            aria-label="Mobile navigation menu"
          >
            <div className="px-4 py-4 space-y-1">
              {/* Simple Links */}
              {allMobileLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  className="block px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-brand-red/5 hover:text-brand-red transition-colors"
                  onClick={() => setMobileOpen(false)}
                  role="menuitem"
                >
                  {link.name}
                </Link>
              ))}

              <Link href="/search" onClick={() => setMobileOpen(false)} role="menuitem"
                className="flex items-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-brand-red/5 hover:text-brand-red">
                <Search className="w-4 h-4" /> Search
              </Link>

              {/* Divider */}
              <div className="my-3 border-t border-gray-100" />

              {/* Auth Actions */}
              {isSignedIn ? (
                <div className="space-y-2">
                  <Link
                    href="/dashboard"
                    className="flex items-center justify-center gap-1.5 w-full px-4 py-2.5 bg-brand-red text-white text-sm font-semibold rounded-lg hover:bg-brand-red/90 transition-colors mt-2"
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
                    className="block px-3 py-2 text-sm font-medium text-gray-700 rounded-lg hover:bg-brand-red/5 hover:text-brand-red transition-colors"
                    onClick={() => setMobileOpen(false)}
                    role="menuitem"
                  >
                    Log in
                  </Link>
                  <Link
                    href="/sign-up"
                    className="block w-full text-center px-4 py-2.5 bg-brand-red text-white text-sm font-semibold rounded-lg hover:bg-brand-red/90 transition-colors mt-2"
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
