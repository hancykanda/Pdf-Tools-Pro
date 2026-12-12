import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import SplitPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Split PDF Online Free',
  description: 'Extract page ranges or cut a PDF into several documents. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/split',
});

export default function Page() { return <SplitPage />; }
