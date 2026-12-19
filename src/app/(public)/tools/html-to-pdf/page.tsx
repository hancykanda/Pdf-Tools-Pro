import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import HTMLtoPDFPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'HTML to PDF Converter — Free Online',
  description: 'Convert HTML files or web pages to PDF. Free online, no sign-up required.',
  path: '/tools/html-to-pdf',
});

export default function Page() { return (<><HTMLtoPDFPage /><ToolHowTo slug="html-to-pdf" /></>); }
