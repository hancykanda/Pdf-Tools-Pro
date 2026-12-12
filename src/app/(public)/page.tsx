import type { Metadata } from 'next';
import HomeClient from './HomeClient';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'NECTA Past Papers, Notes & Free PDF Tools',
  description: 'Get NECTA past papers, study notes and TIE books. Merge, compress and convert PDFs free. For Tanzanian students and teachers.',
  path: '/',
});

export default function HomePage() {
  return <HomeClient />;
}
