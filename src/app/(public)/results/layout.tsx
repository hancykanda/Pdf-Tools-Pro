import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';

/** Results section — main navigation is the shared SiteHeader from (public)/layout.tsx. */
export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#fdf9fb]">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Results', path: '/results' }])} />
      <main>{children}</main>
    </div>
  );
}
