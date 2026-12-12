import type { Metadata, Viewport } from 'next';
import { Providers } from '@/components/providers';
import './globals.css';

const SITE_URL = 'https://zevpdf.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'NECTA Past Papers, Notes & Free PDF Tools',
    template: '%s | ZevPdf',
  },
  description: 'Get NECTA past papers, study notes and TIE books. Merge, compress and convert PDFs free. For Tanzanian students and teachers.',
  keywords: ['NECTA past papers', 'study notes', 'TIE books', 'merge PDF', 'compress PDF', 'convert PDF', 'Tanzania', 'teacher tools'],
  authors: [{ name: 'ZevPdf' }],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: { url: '/icon.png', type: 'image/png', sizes: '512x512' },
  },
  // No global canonical here: each page sets its own self-referencing canonical.
  openGraph: {
    title: 'NECTA Past Papers, Notes & Free PDF Tools',
    description: 'Get NECTA past papers, study notes and TIE books. Merge, compress and convert PDFs free. For Tanzanian students and teachers.',
    type: 'website',
    siteName: 'ZevPdf',
    locale: 'en_US',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'ZevPdf — Past papers, notes and free PDF tools' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'NECTA Past Papers, Notes & Free PDF Tools',
    description: 'Get NECTA past papers, study notes and TIE books. Merge, compress and convert PDFs free.',
    images: ['/og-image.png'],
  },
};

export const viewport: Viewport = {
  themeColor: '#15803d',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <html lang="en">
        <head>
          <script
            async
            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2242827694058170"
            crossOrigin="anonymous"
          />
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                '@context': 'https://schema.org',
                '@graph': [
                  {
                    '@type': 'Organization',
                    name: 'ZevPdf',
                    url: SITE_URL,
                    logo: `${SITE_URL}/og-image.png`,
                    description: 'Free document tools and study resources for students and professionals.',
                  },
                  {
                    '@type': 'WebSite',
                    name: 'ZevPdf',
                    url: SITE_URL,
                    inLanguage: 'en',
                    potentialAction: {
                      '@type': 'SearchAction',
                      target: `${SITE_URL}/search?q={search_term_string}`,
                      'query-input': 'required name=search_term_string',
                    },
                  },
                  {
                    '@type': 'SoftwareApplication',
                    name: 'ZevPdf',
                    applicationCategory: 'UtilitiesApplication',
                    operatingSystem: 'Any (web browser)',
                    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
                    description: 'Over 30 free online tools to merge, split, compress and convert documents, plus NECTA past papers, study notes and TIE books.',
                  },
                ],
              }),
            }}
          />
        </head>
        <body className="min-h-screen bg-[#F8F9FA] text-brand-dark antialiased">
          {children}
        </body>
      </html>
    </Providers>
  );
}