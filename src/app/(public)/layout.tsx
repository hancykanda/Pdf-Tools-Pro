import SiteHeader from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';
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
      <div className="min-h-screen flex flex-col overflow-x-clip bg-[#fdf9fb] text-brand-dark">
        <SiteHeader />
        <main className="flex-grow">{children}</main>
        <SiteFooter />
      </div>
    </BrandingProvider>
  );
}