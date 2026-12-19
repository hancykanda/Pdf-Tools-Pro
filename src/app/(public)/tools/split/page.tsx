import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import SplitPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Split PDF — Extract Pages Free Online',
  description: 'Extract specific pages or split a PDF into multiple documents. Free online, no sign-up required.',
  path: '/tools/split',
});

export default function Page() { return (<><SplitPage /><ToolHowTo slug="split" /></>); }
