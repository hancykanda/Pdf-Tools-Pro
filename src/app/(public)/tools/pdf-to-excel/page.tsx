import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToExcelPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to Excel Converter — Free Online',
  description: 'Convert PDF tables to Excel spreadsheets (XLSX). Free online, no sign-up required.',
  path: '/tools/pdf-to-excel',
});

export default function Page() { return (<><PdfToExcelPage /><ToolHowTo slug="pdf-to-excel" /></>); }
