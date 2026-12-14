import type { Metadata } from 'next';
import { SchoolsHeader } from '@/components/schools/SchoolsHeader';
import { SchoolsFooter } from '@/components/schools/SchoolsFooter';
import { pageMetadata } from '@/lib/seo';
import { getCurrentUser } from '@/lib/auth';
import './schools.css';

// Distinct visual section: its own header/footer, but shares the ZevPdf account.
export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Find Schools in Tanzania',
    description: 'Browse nurseries, primary, secondary, vocational schools, colleges and universities in Tanzania by level, region and curriculum.',
    path: '/schools',
  }),
};

export default async function SchoolsLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  const headerUser = user ? { role: user.role as string, name: user.name } : null;
  return (
    <div className="sc-root min-h-screen flex flex-col bg-white">
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&family=DM+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      <SchoolsHeader user={headerUser} />
      <main className="flex-grow">{children}</main>
      <SchoolsFooter />
    </div>
  );
}