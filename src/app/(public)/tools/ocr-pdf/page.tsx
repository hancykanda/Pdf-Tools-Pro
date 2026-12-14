import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import OCRPDFPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'OCR PDF Online Free',
  description: 'Make scanned PDFs searchable and selectable. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/ocr-pdf',
});

export default function Page() { return (<><OCRPDFPage /><ToolHowTo slug="ocr-pdf" /></>); }
