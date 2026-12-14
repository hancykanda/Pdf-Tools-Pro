import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToExcelPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to Excel Online Free',
  description: 'Extract tables from PDF to Excel spreadsheets. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/pdf-to-excel',
});

export default function Page() { return (<><PdfToExcelPage /><ToolHowTo slug="pdf-to-excel" /></>); }
