import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import RepairPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Repair PDF Online Free',
  description: 'Fix corrupted or damaged PDF files. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/repair-pdf',
});

export default function Page() { return <RepairPdfPage />; }
