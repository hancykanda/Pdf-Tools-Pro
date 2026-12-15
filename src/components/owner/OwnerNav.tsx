'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Inbox, LayoutDashboard, School, Star, TrendingUp, ExternalLink, LogOut, Menu, X } from 'lucide-react';
import { authClient } from '@/lib/auth-client';

const LINKS = [
  { href: '/owner', label: 'Overview', icon: LayoutDashboard },
  { href: '/owner/school', label: 'My School', icon: School },
  { href: '/owner/reviews', label: 'Reviews', icon: Star },
  { href: '/owner/leads', label: 'Leads', icon: Inbox },
  { href: '/owner/analytics', label: 'Analytics', icon: TrendingUp },
];

export function OwnerNav({ name, email }: { name: string | null; email: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function signOut() {
    await authClient.signOut();
    router.push('/');
    router.refresh();
  }

  return (
    <>
      <nav className="hidden items-center gap-1 md:flex">
        {LINKS.map((l) => {
          const active = pathname === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                active ? 'bg-[#fbf2f5] text-[#5c0632]' : 'text-[#5c2a45] hover:bg-[#fbf2f5]'
              }`}
            >
              <l.icon className="h-4 w-4" /> {l.label}
            </Link>
          );
        })}
        <a href="https://zevpdf.com/schools" className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#5c2a45] hover:bg-[#fbf2f5]">
          <ExternalLink className="h-4 w-4" /> View directory
        </a>
        <button onClick={signOut} className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-[#5c2a45] hover:bg-[#fbf2f5]" title={`Sign out ${email}`}>
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </nav>
      <button className="md:hidden rounded-lg p-2 text-[#5c0632] hover:bg-[#fbf2f5]" onClick={() => setOpen((o) => !o)} aria-label="Menu">
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full border-b border-[#ecd8e1] bg-white p-3 md:hidden">
          <p className="px-2 pb-2 text-xs text-[#8a6b7b]">Signed in as {name || email}</p>
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#5c2a45] hover:bg-[#fbf2f5]">
              <l.icon className="h-4 w-4" /> {l.label}
            </Link>
          ))}
          <a href="https://zevpdf.com/schools" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-[#5c2a45] hover:bg-[#fbf2f5]">
            <ExternalLink className="h-4 w-4" /> View directory
          </a>
          <button onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-[#5c2a45] hover:bg-[#fbf2f5]">
            <LogOut className="h-4 w-4" /> Sign out
          </button>
        </div>
      )}
    </>
  );
}