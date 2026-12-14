import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PDFtoMarkdownPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to Markdown PDF Online Free',
  description: 'Convert PDF documents to Markdown format. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/pdf-to-markdown',
});

export default function Page() { return (<><PDFtoMarkdownPage /><ToolHowTo slug="pdf-to-markdown" /></>); }
