import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { GraduationCap } from 'lucide-react';
import { getCurrentUser } from '@/lib/auth';
import { OwnerNav } from '@/components/owner/OwnerNav';

export const metadata: Metadata = {
  title: 'School Owner Console',
  robots: { index: false, follow: false },
};

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/sign-in');
  if (user.role !== 'SCHOOL_OWNER' && user.role !== 'ADMIN') redirect('/dashboard');

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/owner" className="flex items-center gap-2 font-display text-lg font-extrabold text-[#0f6b46]">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f6b46] text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            Owner Console
          </Link>
          <OwnerNav name={user.name} email={user.email} />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </div>
  );
}