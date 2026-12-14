import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ComparePdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Compare PDF Online Free',
  description: 'See exactly what changed between two PDFs, side by side. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/compare-pdf',
});

export default function Page() { return (<><ComparePdfPage /><ToolHowTo slug="compare-pdf" /></>); }
