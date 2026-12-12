import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import JpgToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'JPG to PDF Online Free',
  description: 'Combine JPG and PNG images into a single PDF. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/jpg-to-pdf',
});

export default function Page() { return <JpgToPdfPage />; }
