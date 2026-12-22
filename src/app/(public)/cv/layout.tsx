import Link from 'next/link';
import { Suspense } from 'react';
import { CvSwitcher } from '@/components/cv/CvSwitcher';

export default function CvLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/cv" className="text-lg font-bold text-brand-dark hover:text-primary">
              CV Tools
            </Link>
            <Suspense fallback={null}>
              <CvSwitcher />
            </Suspense>
          </div>
        </div>
      </div>
      {children}
    </>
  );
}
