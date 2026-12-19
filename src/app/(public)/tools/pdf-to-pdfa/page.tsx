import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToPdfaPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to PDF/A Converter — Free Online',
  description: 'Convert PDF to PDF/A format for long-term archiving. Free online, no sign-up required.',
  path: '/tools/pdf-to-pdfa',
});

export default function Page() { return (<><PdfToPdfaPage /><ToolHowTo slug="pdf-to-pdfa" /></>); }
