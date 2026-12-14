import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import MergePage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Merge PDF Online Free',
  description: 'Combine multiple PDF documents into a single file. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/merge',
});

export default function Page() { return (<><MergePage /><ToolHowTo slug="merge" /></>); }
