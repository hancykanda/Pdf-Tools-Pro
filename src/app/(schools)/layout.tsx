import type { Metadata } from 'next';
import { SchoolsHeader } from '@/components/schools/SchoolsHeader';
import { SchoolsFooter } from '@/components/schools/SchoolsFooter';
import { pageMetadata } from '@/lib/seo';
import './schools.css';

// Distinct visual section: its own header/footer, sharing the ZevPdf account.
export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Find Schools in Tanzania',
    description: 'Browse nurseries, primary, secondary, vocational schools, colleges and universities in Tanzania by level, region and curriculum.',
    path: '/schools',
  }),
};

export default function SchoolsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="sc-root min-h-screen flex flex-col bg-white">
      <SchoolsHeader />
      <main className="flex-grow">{children}</main>
      <SchoolsFooter />
    </div>
  );
}