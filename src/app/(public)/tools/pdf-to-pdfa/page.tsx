import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToPdfaPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to PDF/A Online Free',
  description: 'Convert PDF to PDF/A format for long-term archiving. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/pdf-to-pdfa',
});

export default function Page() { return (<><PdfToPdfaPage /><ToolHowTo slug="pdf-to-pdfa" /></>); }
