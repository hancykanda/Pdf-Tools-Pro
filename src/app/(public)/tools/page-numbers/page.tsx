import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PageNumbersPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Add Page Numbers to PDF — Free Online',
  description: 'Add page numbers to PDF documents. Free online, no sign-up required.',
  path: '/tools/page-numbers',
});

export default function Page() { return (<><PageNumbersPage /><ToolHowTo slug="page-numbers" /></>); }
