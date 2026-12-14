import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ExtractPagesPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Extract Pages from PDF Online Free',
  description: 'Pick the pages you want to keep and save them as a new PDF. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/extract-pages',
});

export default function Page() { return (<><ExtractPagesPage /><ToolHowTo slug="extract-pages" /></>); }
