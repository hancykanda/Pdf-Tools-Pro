import { Suspense } from 'react';
import { CvSwitcher } from '@/components/cv/CvSwitcher';

/** CV country/locale context bar — main site header comes from (public)/layout.tsx. */
export default function CvLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="border-b-2 border-[#c8a45c] bg-[#5c0632]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-2.5 min-[480px]:flex-row min-[480px]:flex-wrap min-[480px]:items-center min-[480px]:justify-between sm:px-6 lg:px-8">
          <p className="shrink-0 text-xs font-bold uppercase tracking-[0.18em] text-[#e8c88a]">CV Suite</p>
          <Suspense fallback={null}>
            <CvSwitcher />
          </Suspense>
        </div>
      </div>
      {children}
    </>
  );
}
