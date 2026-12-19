import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import MergePage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Merge PDF — Combine PDF Files Free Online',
  description: 'Combine multiple PDF documents into a single file. Free online, no sign-up required.',
  path: '/tools/merge',
});

export default function Page() { return (<><MergePage /><ToolHowTo slug="merge" /></>); }
