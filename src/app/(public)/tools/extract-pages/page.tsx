import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ExtractPagesPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Extract Pages from PDF — Free Online',
  description: 'Extract specific pages from a PDF into a new document. Free online, no sign-up required.',
  path: '/tools/extract-pages',
});

export default function Page() { return (<><ExtractPagesPage /><ToolHowTo slug="extract-pages" /></>); }
