import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Providers } from '@/components/providers';
import AnalyticsPageView from '@/components/layout/AnalyticsPageView';
import { inter } from './fonts';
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
  // AdSense site-verification meta tag: Google's lightweight ownership signal,
  // equivalent to the ad code snippet for verification, with no blocking JS.
  // Keep alongside /ads.txt (already published at the domain root).
  other: {
    'google-adsense-account': 'ca-pub-2242827694058170',
  },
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
      <html lang="en" className={inter.variable}>
        <head>
          {/* AdSense is verified via the google-adsense-account meta tag above
              and /ads.txt. The full loader is intentionally not injected until
              ad units are actually placed, to keep the site fast. */}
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
          {/* Google Tag Manager — container GTM-PCCH4TVG */}
          <noscript>
            <iframe
              src="https://www.googletagmanager.com/ns.html?id=GTM-PCCH4TVG"
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
              title="Google Tag Manager"
            />
          </noscript>
          <Script
            id="gtm-container"
            strategy="lazyOnload"
            dangerouslySetInnerHTML={{
              __html: `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-PCCH4TVG');`,
            }}
          />
          <Script
            id="ga4-loader"
            src="https://www.googletagmanager.com/gtag/js?id=G-Q31ZXPPEC1"
            strategy="afterInteractive"
          />
          <Script
            id="ga4-init"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());
gtag('config', 'G-Q31ZXPPEC1');`,
            }}
          />
          <AnalyticsPageView />
          {children}
        </body>
      </html>
    </Providers>
  );
}