import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import RotatePdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Rotate PDF Online Free',
  description: 'Rotate PDF pages to any angle. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/rotate-pdf',
});

export default function Page() { return <RotatePdfPage />; }
