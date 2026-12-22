import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import './results-maktaba.css';

/** Results section — main navigation is the shared SiteHeader from (public)/layout.tsx. */
export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mk-page">
      <JsonLd data={breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Results', path: '/results' }])} />
      {children}
    </div>
  );
}
