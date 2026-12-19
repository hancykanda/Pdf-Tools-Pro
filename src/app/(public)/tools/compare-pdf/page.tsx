import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ComparePdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Compare PDF Files — Free Online Diff Tool',
  description: 'Compare two PDF files side-by-side to find differences. Free online, no sign-up required.',
  path: '/tools/compare-pdf',
});

export default function Page() { return (<><ComparePdfPage /><ToolHowTo slug="compare-pdf" /></>); }
