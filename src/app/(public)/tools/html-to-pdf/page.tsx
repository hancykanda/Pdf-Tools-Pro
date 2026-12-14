import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import HTMLtoPDFPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'HTML to PDF Online Free',
  description: 'Convert any web page or HTML file to a pixel-accurate PDF. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/html-to-pdf',
});

export default function Page() { return (<><HTMLtoPDFPage /><ToolHowTo slug="html-to-pdf" /></>); }
