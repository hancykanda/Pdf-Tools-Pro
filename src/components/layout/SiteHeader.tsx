'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import {
  Menu as MenuIcon, X as XIcon, LayoutDashboard, Search, ChevronDown,
  GraduationCap, Wrench, BarChart3, Briefcase,
  School, FileText, NotebookPen, BookOpen, BookMarked, Trophy,
  LayoutGrid, Layers, Scissors, Minimize2, FileType, Image as ImageIcon, Table,
  Award, Medal, Landmark, Mail, Send, ClipboardCheck,
} from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useBranding } from '@/components/layout/Branding';
import { Logo } from '@/components/layout/Logo';
import logoHeader from '@/branding/logo-header.webp';
import { AccountMenu } from '@/components/layout/AccountMenu';
import { LanguageSwitcher, LanguageSwitcherIcon, useLang } from '@/components/layout/LanguageSwitcher';

import { Button } from '@/components/ui/button';

type NavLink = { name: string; href: string; key?: string; icon: LucideIcon };
type NavGroup = { id: string; label: string; key: string; icon: LucideIcon; items: NavLink[]; more?: NavLink };

const GROUPS: NavGroup[] = [
  {
    id: 'education', label: 'Education', key: 'nav.education', icon: GraduationCap,
    items: [
      { name: 'Schools', href: '/schools', key: 'nav.schools', icon: School },
      { name: 'Past Papers', href: '/past-papers', key: 'nav.papers', icon: FileText },
      { name: 'Study Notes', href: '/notes', key: 'nav.notes', icon: NotebookPen },
      { name: 'TIE Books', href: '/books', key: 'nav.books', icon: BookOpen },
      { name: 'Book Analysis', href: '/books-analysis', key: 'nav.analysis', icon: BookMarked },
      { name: 'Study Guides', href: '/learn', icon: GraduationCap },
    ],
    more: { name: 'School Rankings', href: '/schools/rankings', icon: Trophy },
  },
  {
    id: 'tools', label: 'PDF Tools', key: 'nav.tools', icon: Wrench,
    items: [
      { name: 'All PDF Tools', href: '/tools', icon: LayoutGrid },
      { name: 'Merge PDF', href: '/tools/merge', icon: Layers },
      { name: 'Split PDF', href: '/tools/split', icon: Scissors },
      { name: 'Compress PDF', href: '/tools/compress', icon: Minimize2 },
      { name: 'PDF to Word', href: '/tools/pdf-to-word', icon: FileText },
      { name: 'Word to PDF', href: '/tools/word-to-pdf', icon: FileType },
      { name: 'JPG to PDF', href: '/tools/jpg-to-pdf', icon: ImageIcon },
      { name: 'PDF to Excel', href: '/tools/pdf-to-excel', icon: Table },
    ],
  },
  {
    id: 'results', label: 'Results', key: 'nav.results', icon: BarChart3,
    items: [
      { name: 'NECTA Results 2025', href: '/results', icon: BarChart3 },
      { name: 'Standard 4 (SFNA)', href: '/results/standard-4', icon: Award },
      { name: 'Form 2 (FTNA)', href: '/results/form-2', icon: Medal },
      { name: 'School Results', href: '/schools/results', icon: Trophy },
      { name: 'HESLB Loan Guide', href: '/learn/jinsi-ya-kuangalia-hali-ya-mkopo-wa-heslb-olams', icon: Landmark },
    ],
  },
  {
    id: 'careers', label: 'Careers', key: 'nav.careers', icon: Briefcase,
    items: [
      { name: 'Daily Jobs', href: '/jobs', key: 'nav.jobs', icon: Briefcase },
      { name: 'CV Suite', href: '/cv', icon: FileText },
      { name: 'Formal Letters', href: '/cv/tz/letters', icon: Mail },
      { name: 'Application Emails', href: '/cv/tz/application-emails', icon: Send },
      { name: 'Portal Checklists', href: '/cv/tz/checklists', icon: ClipboardCheck },
    ],
  },
];

const navBtn = 'px-3 text-sm font-semibold text-[#3a2030] hover:text-[#5c0632] hover:bg-[#fbf2f5]';
const linkCls = 'flex min-h-10 items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#3a2030] hover:bg-[#fbf2f5] hover:text-[#5c0632]';


function NavItemLink({ item, text, onClick }: { item: NavLink; text: string; onClick: () => void }) {
  return (
    <Link href={item.href} className={linkCls} onClick={onClick}>
      <item.icon className="h-4 w-4 shrink-0 text-[#b08d9e]" aria-hidden="true" />
      <span>{text}</span>
    </Link>
  );
}

export default function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const { t } = useLang();

  const brand = useBranding();
  const logoSrc = brand.siteLogoLightUrl || brand.siteLogoUrl;
  const { data: session, isPending } = authClient.useSession();
  const isSignedIn = !isPending && Boolean(session?.user);

  useEffect(() => {
    function onKey(e: KeyboardEvent) { if (e.key === 'Escape') { setOpenGroup(null); setMobileOpen(false); } }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const label = (item: { name: string; key?: string }) => (item.key ? t(item.key) : item.name);
  const active = GROUPS.find((g) => g.id === openGroup);

  return (
    <header className="sticky top-0 z-50 border-b border-[#ecd8e1] bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex min-h-10 shrink-0 items-center gap-2.5" aria-label="ZevPdf home" onClick={() => setOpenGroup(null)}>
          {logoSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <Image src={logoHeader} alt={brand.siteName} width={140} height={36} priority className="h-7 w-auto object-contain sm:h-8" />
          ) : (
            <Logo />
          )}
        </Link>

        {/* Desktop: simple collapse/expand group buttons */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Main navigation">
          {GROUPS.map((group) => (
            <Button
              key={group.id}
              type="button"
              variant="ghost"
              aria-expanded={openGroup === group.id}
              onClick={() => setOpenGroup(openGroup === group.id ? null : group.id)}
              className={`${navBtn} gap-1.5 ${openGroup === group.id ? 'bg-[#fbf2f5] text-[#5c0632]' : ''}`}
            >
              <group.icon className="h-4 w-4 text-[#8a6b7b]" aria-hidden="true" />
              {t(group.key)}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${openGroup === group.id ? 'rotate-180' : ''}`} />
            </Button>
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

        {/* Mobile header actions: search + language icon (menu keeps only nav/auth) */}
        <div className="ml-auto flex items-center gap-1 lg:hidden">
          <Button asChild variant="ghost" size="icon" aria-label="Search" className="h-10 w-10 shrink-0 text-[#5c0632] hover:bg-[#fbf2f5]">
            <Link href="/search"><Search className="h-5 w-5" /></Link>
          </Button>
          <LanguageSwitcherIcon />
        </div>

        {/* Mobile toggle */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="h-10 w-10 shrink-0 text-[#5c0632] hover:bg-[#fbf2f5] lg:hidden"
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <XIcon className="h-6 w-6" /> : <MenuIcon className="h-6 w-6" />}
        </Button>
      </div>

      {/* Desktop collapsible panel — one clean group at a time */}
      {active && (
        <div className="hidden border-t border-[#ecd8e1] bg-white shadow-sm lg:block">
          <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between mb-3">
              <h2 className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#b08d9e]">
                <active.icon className="h-4 w-4" aria-hidden="true" /> {t(active.key)}
              </h2>
              <button type="button" onClick={() => setOpenGroup(null)} className="inline-flex min-h-10 items-center px-2 text-xs font-semibold text-[#5c0632] hover:underline">
                Close ✕
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1 sm:grid-cols-4">
              {active.items.map((item) => <NavItemLink key={item.href} item={item} text={label(item)} onClick={() => setOpenGroup(null)} />)}
              {active.more && <NavItemLink item={active.more} text={label(active.more)} onClick={() => setOpenGroup(null)} />}
            </div>
          </div>
        </div>
      )}

      {/* Mobile accordion */}
      {mobileOpen && (
        <div id="mobile-menu" className="max-h-[80vh] overflow-y-auto border-t border-[#ecd8e1] bg-white lg:hidden">
          <div className="space-y-1 px-4 py-3">
            {GROUPS.map((group) => (
              <div key={group.id} className="border-b border-[#f4eef1] last:border-0">
                <button
                  type="button"
                  onClick={() => setMobileGroup(mobileGroup === group.id ? null : group.id)}
                  aria-expanded={mobileGroup === group.id}
                  className="flex w-full items-center justify-between py-3 text-sm font-bold text-[#450425]"
                >
                  <span className="flex items-center gap-2">
                    <group.icon className="h-4 w-4 text-[#8a6b7b]" aria-hidden="true" />
                    {t(group.key)}
                  </span>
                  <ChevronDown className={`h-4 w-4 transition-transform ${mobileGroup === group.id ? 'rotate-180' : ''}`} />
                </button>
                {mobileGroup === group.id && (
                  <div className="grid grid-cols-2 gap-1 pb-3">
                    {group.items.map((item) => <NavItemLink key={item.href} item={item} text={label(item)} onClick={() => setMobileOpen(false)} />)}
                    {group.more && <NavItemLink item={group.more} text={label(group.more)} onClick={() => setMobileOpen(false)} />}
                  </div>
                )}
              </div>
            ))}

            <div className="flex flex-wrap items-center gap-2 pt-3 text-sm">
              <Link href="/contact" onClick={() => setMobileOpen(false)} className={linkCls}>{t('nav.contact')}</Link>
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
                  <Link href="/sign-in" onClick={() => setMobileOpen(false)} className={linkCls}>{t('auth.login')}</Link>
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
  );
}
