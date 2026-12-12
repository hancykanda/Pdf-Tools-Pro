import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import EditPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Edit PDF Online Free',
  description: 'Add text, images, and shapes to PDF documents. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/edit-pdf',
});

export default function Page() { return <EditPdfPage />; }
