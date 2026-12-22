import { Suspense } from 'react';
import { CvSwitcher } from '@/components/cv/CvSwitcher';

/** CV country/locale context bar — main site header comes from (public)/layout.tsx. */
export default function CvLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="border-b border-[#ecd8e1] bg-[#fdf9fb]">
        <div className="mx-auto max-w-6xl px-4 py-2.5 sm:px-6">
          <Suspense fallback={null}>
            <CvSwitcher />
          </Suspense>
        </div>
      </div>
      {children}
    </>
  );
}
