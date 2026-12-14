import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ExcelToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Excel to PDF Online Free',
  description: 'Convert Excel spreadsheets to PDF format. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/excel-to-pdf',
});

export default function Page() { return (<><ExcelToPdfPage /><ToolHowTo slug="excel-to-pdf" /></>); }
