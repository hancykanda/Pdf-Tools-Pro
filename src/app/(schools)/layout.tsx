import type { Metadata } from 'next';
import SiteHeader from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import TrendingSlider from '@/components/layout/TrendingSlider';
import { BrandingProvider } from '@/components/layout/Branding';
import { getSiteBranding } from '@/lib/settings';
import { pageMetadata } from '@/lib/seo';
import './schools.css';

export const metadata: Metadata = {
  ...pageMetadata({
    title: 'Find Schools in Tanzania',
    description: 'Browse nurseries, primary, secondary, vocational schools, colleges and universities in Tanzania by level, region and curriculum.',
    path: '/schools',
  }),
};

export default async function SchoolsLayout({ children }: { children: React.ReactNode }) {
  const branding = await getSiteBranding();
  return (
    <BrandingProvider initial={branding}>
      <div className="sc-root min-h-screen flex flex-col bg-white">
        <SiteHeader />
        <main className="flex-grow">{children}</main>
        <SiteFooter />
        <TrendingSlider />
      </div>
    </BrandingProvider>
  );
}
