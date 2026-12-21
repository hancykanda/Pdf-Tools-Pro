'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { authClient } from '@/lib/auth-client';
import logoSchools from '@/branding/logo-footer.webp';
import { LanguageSwitcher, useLang } from '@/components/layout/LanguageSwitcher';

const primary = [
  { href: '/schools', label: 'Home' },
  { href: '/schools/search', label: 'Find a School' },
  { href: '/schools/match', label: 'Match Me' },
  { href: '/schools#categories', label: 'Browse' },
];

const resources = [
  { href: '/schools/results', label: 'NECTA Results', note: 'Results by year, exam and school' },
  { href: '/schools/rankings', label: 'School Rankings', note: 'Compare real NECTA performance' },
  { href: '/schools/shortlist', label: 'Saved Shortlist', note: 'Schools you saved, ready to apply' },
  { href: 'https://zevpdf.com/past-papers', label: 'Past Papers & Answers', note: 'NECTA papers for every class' },
  { href: 'https://zevpdf.com/notes', label: 'Notes & Books', note: 'Study notes and TIE books' },
  { href: 'https://zevpdf.com/books-analysis', label: 'Book Analyses', note: 'Plays, novels and poetry' },
  { href: 'https://zevpdf.com/tools', label: 'Free PDF Tools', note: 'Merge, split, convert PDFs' },
  { href: 'https://zevpdf.com/jobs', label: 'Jobs', note: 'Daily jobs in Tanzania' },
];

const trailing = [{ href: '/schools/shortlist', label: 'Shortlist' }, { href: '/schools/for-schools', label: 'For Schools' }];

const swResources: Record<string, { label: string; note: string }> = {
  '/schools/results': { label: 'Matokeo ya NECTA', note: 'Matokeo kwa mwaka, mtihani na shule' },
  '/schools/rankings': { label: 'Orodha ya Shule', note: 'Linganisha ufaulu halisi wa NECTA' },
  '/schools/shortlist': { label: 'Orodha Yangu', note: 'Shule ulizohifadhi, tayari kuomba' },
  'https://zevpdf.com/past-papers': { label: 'Mitihani ya Nyuma', note: 'Mitihani ya NECTA kwa kila darasa' },
  'https://zevpdf.com/notes': { label: 'Notisi na Vitabu', note: 'Notisi za masomo na vitabu vya TIE' },
  'https://zevpdf.com/books-analysis': { label: 'Uchambuzi wa Vitabu', note: 'Tamthiliya, riwaya na mashairi' },
  'https://zevpdf.com/tools': { label: 'Zana za PDF', note: 'Unganisha, gawanya, badilisha PDF' },
  'https://zevpdf.com/jobs': { label: 'Kazi', note: 'Kazi za kila siku Tanzania' },
};

export function SchoolsHeader() {
  const [open, setOpen] = useState(false);
  const [resOpen, setResOpen] = useState(false);
  const pathname = usePathname();
  const { t } = useLang();
  const isSw = pathname?.startsWith('/sw') ?? false;
  const KEY: Record<string, string> = {
    '/schools': 'schools.home', '/schools/search': 'schools.find', '/schools/match': 'schools.match',
    '/schools#categories': 'schools.browse', '/schools/results': 'schools.results',
    '/schools/rankings': 'schools.rankings', '/schools/country': 'schools.countries',
    '/schools/shortlist': 'schools.shortlist', '/schools/for-schools': 'schools.forSchools',
    'https://zevpdf.com/past-papers': 'schools.papers', 'https://zevpdf.com/notes': 'schools.notes',
    'https://zevpdf.com/books-analysis': 'schools.analysis', 'https://zevpdf.com/tools': 'schools.tools',
  };
  const label = (item: { href: string; label: string }) => isSw ? item.label : t(KEY[item.href] || item.label);
  const primaryNav = isSw
    ? [
        { href: '/sw/schools', label: 'Mwanzo' },
        { href: '/schools/search', label: 'Tafuta Shule' },
        { href: '/schools/match', label: 'Nilinganishe' },
        { href: '/sw/schools/region', label: 'Vinjari' },
      ]
    : primary.map((x) => ({ ...x, label: label(x) }));
  const resourcesNav = isSw
    ? resources.map((r) => ({ ...r, ...(swResources[r.href] ?? {}) }))
    : resources.map((r) => ({ ...r, label: label(r) }));
  const trailingNav = isSw
    ? [{ href: '/schools/shortlist', label: 'Orodha' }, { href: '/schools/for-schools', label: 'Kwa Shule' }]
    : trailing.map((x) => ({ ...x, label: label(x) }));
  const resourcesLabel = isSw ? 'Rasilimali' : t('schools.resources');
  const listLabel = isSw ? 'Sajili shule yako' : t('schools.list');
  const { data: session } = authClient.useSession();
  const user = session?.user as { role?: string; name?: string | null } | undefined;
  const dashboardHref = user?.role === 'SCHOOL_OWNER' ? '/owner' : '/dashboard';
  const dropdownRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) setResOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setResOpen(false);
    }
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    setOpen(false);
    setResOpen(false);
  }, [pathname]);

  return (
    <header className="sc-header">
      <div className="sc-header-inner">
        <Link href="/schools" className="sc-logo" aria-label="ZevPdf Schools home">
          <Image src={logoSchools} alt="ZevPdf Schools" width={150} height={32} priority className="sc-logo-img" />
        </Link>

        <nav className="sc-nav" aria-label="Schools navigation">
          <ul>
            {primaryNav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={pathname === l.href ? 'active' : ''}>{l.label}</Link>
              </li>
            ))}

            <li className="sc-nav-dropdown" ref={dropdownRef}>
              <button
                type="button"
                className={`sc-nav-dropbtn${resOpen ? ' open' : ''}`}
                aria-expanded={resOpen}
                aria-haspopup="true"
                onClick={() => setResOpen((v) => !v)}
              >
                {resourcesLabel} <ChevronDown className="h-3.5 w-3.5" />
              </button>
              {resOpen && (
                <div className="sc-nav-menu" role="menu">
                  {resourcesNav.map((r) => (
                    <a key={r.href} href={r.href} role="menuitem" className="sc-nav-menu-item">
                      <span className="sc-nav-menu-label">{r.label}</span>
                      <span className="sc-nav-menu-note">{r.note}</span>
                    </a>
                  ))}
                </div>
              )}
            </li>

            {trailingNav.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={pathname === l.href ? 'active' : ''}>{l.label}</Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="sc-header-actions">
          <Link href="/schools/search" className="sc-icon-btn" aria-label="Search schools">
            <Search className="h-[18px] w-[18px]" />
          </Link>
          <LanguageSwitcher compact />
          {user ? (
            <Link href={dashboardHref} className="sc-auth-link">
              {user.role === 'SCHOOL_OWNER' ? 'Owner console' : 'Dashboard'}
            </Link>
          ) : (
            <>
              <a href="https://zevpdf.com/sign-in" className="sc-auth-link">Log in</a>
              <Link href="/schools/for-schools" className="sc-btn sc-btn-gold">{listLabel}</Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="sc-menu-btn"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <nav className="sc-mobile-nav" aria-label="Mobile navigation">
          {[...primaryNav, { href: '/schools/for-schools', label: trailingNav[1]?.label ?? 'For Schools' }].map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>{l.label}</Link>
          ))}

          <p className="sc-mobile-label">{resourcesLabel}</p>
          {resourcesNav.map((r) => (
            <a key={r.href} href={r.href}>{r.label}</a>
          ))}

          <div className="sc-mobile-auth">
            {user ? (
              <Link href={dashboardHref} onClick={() => setOpen(false)}>
                {user.role === 'SCHOOL_OWNER' ? 'Owner console' : 'Dashboard'}
              </Link>
            ) : (
              <a href="https://zevpdf.com/sign-in">Log in</a>
            )}
            <Link href="/schools/for-schools" className="sc-btn sc-btn-gold" onClick={() => setOpen(false)}>
              {listLabel}
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
