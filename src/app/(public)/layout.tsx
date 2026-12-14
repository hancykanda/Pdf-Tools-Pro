import SiteHeader from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AdSlot } from '@/components/layout/AdSlot';
import { BrandingProvider } from '@/components/layout/Branding';
import { getSiteBranding } from '@/lib/settings';

// Branding is admin-editable, so render public pages per request instead of
// baking the logo/name into static HTML at build time.
// export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  // Resolve branding on the server so the logo is present in the first HTML
  // paint. Fetching it client-side caused a flash of the default wordmark
  // before the uploaded logo appeared.
  const branding = await getSiteBranding();

  return (
    <BrandingProvider initial={branding}>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      <link
        href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;600;700;800;900&family=DM+Sans:wght@300;400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <div className="min-h-screen flex flex-col bg-[#fdf9fb] text-brand-dark">
        <SiteHeader />

        {/* Reserved ad space — activate with an AdSense unit after approval. */}
        <div className="px-4 sm:px-6 lg:px-8 py-3">
          <AdSlot format="banner" />
        </div>

        {/* Main Content */}
        <main className="flex-grow">{children}</main>

        {/* Reserved ad space — activate with an AdSense unit after approval. */}
        <div className="px-4 sm:px-6 lg:px-8 py-6">
          <AdSlot format="responsive" />
        </div>

        <SiteFooter />
      </div>
    </BrandingProvider>
  );
}
