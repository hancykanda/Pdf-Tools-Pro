import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ExcelToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Excel to PDF Converter — Free Online',
  description: 'Convert Excel spreadsheets (XLS, XLSX) to PDF. Free online, no sign-up required.',
  path: '/tools/excel-to-pdf',
});

export default function Page() { return (<><ExcelToPdfPage /><ToolHowTo slug="excel-to-pdf" /></>); }
