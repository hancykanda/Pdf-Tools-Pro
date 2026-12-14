import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PageNumbersPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Add Page Numbers to PDF Online Free',
  description: 'Add page numbers to your PDF document. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/page-numbers',
});

export default function Page() { return (<><PageNumbersPage /><ToolHowTo slug="page-numbers" /></>); }
