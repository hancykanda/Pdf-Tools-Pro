import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { OwnerNav } from '@/components/owner/OwnerNav';
import logoHeader from '@/branding/logo-header.webp';

export const metadata: Metadata = {
  title: 'School Owner Console',
  robots: { index: false, follow: false },
};

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');
  // Any signed-in user may reach the claim form; the individual owner pages
  // below already check that the user actually owns a school.

  return (
    <div className="min-h-screen bg-[#fdf9fb] text-[#2a0a1a]">
      <header className="sticky top-0 z-40 border-b border-[#ecd8e1] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/owner" className="flex items-center gap-3" aria-label="Owner Console home">
            <Image src={logoHeader} alt="ZevPdf" width={120} height={30} className="h-7 w-auto" />
            <span className="hidden h-6 w-px bg-[#ecd8e1] sm:block" />
            <span className="text-sm font-semibold text-[#5c2a45]">Owner Console</span>
          </Link>
          <OwnerNav name={user.name} email={user.email} />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}
