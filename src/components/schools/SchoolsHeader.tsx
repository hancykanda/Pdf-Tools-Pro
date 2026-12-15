'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import logoSchools from '@/branding/logo-footer.webp';

const links = [
  { href: '/schools', label: 'Home' },
  { href: '/schools/secondary', label: 'Find a School' },
  { href: '/schools#categories', label: 'Browse by Category' },
  { href: 'https://zevpdf.com/past-papers', label: 'Past Papers' },
  { href: 'https://zevpdf.com/notes', label: 'Resources' },
  { href: '/schools/for-schools', label: 'For Schools' },
  { href: 'https://zevpdf.com/tools', label: 'PDF Tools' },
];

export function SchoolsHeader() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { data: session } = authClient.useSession();
  const user = session?.user as { role?: string; name?: string | null } | undefined;
  const dashboardHref = user?.role === 'SCHOOL_OWNER' ? '/owner' : '/dashboard';

  return (
    <>
      <div className="sc-topbar">
        <div className="sc-topbar-right" style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <a href="https://zevpdf.com/past-papers">Past Papers &amp; Answers</a>
          <a href="https://zevpdf.com/tools">PDF Tools</a>
          {user ? (
            <>
              <a href={dashboardHref}>{user.role === 'SCHOOL_OWNER' ? 'Owner Console' : 'Dashboard'}</a>
              <a href="/schools/for-schools">List your school</a>
            </>
          ) : (
            <>
              <a href="https://zevpdf.com/sign-in">Log In</a>
              <a href="https://zevpdf.com/sign-up">Sign-Up</a>
            </>
          )}
        </div>
      </div>
      <header className="sc-header">
        <div className="sc-header-inner">
          <Link href="/schools" className="sc-logo" aria-label="ZevPdf Schools home">
            <Image src={logoSchools} alt="ZevPdf Schools" width={150} height={32} priority className="sc-logo-img" />
          </Link>
          <nav className="sc-nav" aria-label="Schools navigation">
            <ul>
              {links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={pathname === l.href ? 'active' : ''}>{l.label}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="sc-header-actions" style={{ display: 'flex', gap: '.7rem', alignItems: 'center' }}>
            <Link href="https://zevpdf.com/tools" className="sc-btn sc-btn-outline">Free PDF Tools</Link>
            <Link href="/schools/search" className="sc-btn sc-btn-primary">Find a School</Link>
          </div>
          <button className="md:hidden p-2 text-white" onClick={() => setOpen(!open)} aria-label="Toggle menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {open && (
          <nav className="md:hidden" style={{ padding: '0 1rem 1rem', display: 'flex', flexDirection: 'column', gap: '.5rem' }}>
            {links.map((l) => (
              <Link key={l.href} href={l.href} style={{ color: '#fff', fontSize: '.9rem' }} onClick={() => setOpen(false)}>{l.label}</Link>
            ))}
          </nav>
        )}
      </header>
    </>
  );
}
