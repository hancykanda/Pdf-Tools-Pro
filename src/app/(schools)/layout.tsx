import type { Metadata } from 'next';
import { SchoolsHeader } from '@/components/schools/SchoolsHeader';
import { SchoolsFooter } from '@/components/schools/SchoolsFooter';
import { pageMetadata, SITE_URL } from '@/lib/seo';

// Distinct visual section: its own header/footer, separate from the ZevPdf app.
export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Find Schools in Tanzania',
    description: 'Browse nurseries, primary, secondary, vocational schools, colleges and universities in Tanzania by level, region and curriculum.',
    path: '/schools',
  }),
};

export default function SchoolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f6f8f7] text-slate-800">
      <SchoolsHeader />
      <main className="flex-grow">{children}</main>
      <SchoolsFooter />
    </div>
  );
}
