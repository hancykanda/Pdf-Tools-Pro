import { Inter } from 'next/font/google';

// Self-hosted (downloaded at build) — no render-blocking Google Fonts request.
// Inter is the single typeface used across the whole site (matching the
// reference design at genesisschools.co.tz). Variable font covers 100–900.
export const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});