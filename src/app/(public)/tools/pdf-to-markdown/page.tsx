import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PDFtoMarkdownPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to Markdown Converter — Free Online',
  description: 'Convert PDF to Markdown format. Free online, no sign-up required.',
  path: '/tools/pdf-to-markdown',
});

export default function Page() { return (<><PDFtoMarkdownPage /><ToolHowTo slug="pdf-to-markdown" /></>); }
