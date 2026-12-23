import { Suspense } from 'react';
import { CvSwitcher } from '@/components/cv/CvSwitcher';

/** CV country/locale context bar — main site header comes from (public)/layout.tsx. */
export default function CvLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="border-b-2 border-[#c8a45c] bg-[#5c0632]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:px-8">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#e8c88a]">CV Suite</p>
          <Suspense fallback={null}>
            <CvSwitcher />
          </Suspense>
        </div>
      </div>
      {children}
    </>
  );
}
