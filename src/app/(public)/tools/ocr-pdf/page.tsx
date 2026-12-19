import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import OCRPDFPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'OCR PDF — Convert Scanned PDF to Text Free',
  description: 'Add searchable text layer to scanned PDFs using OCR (Optical Character Recognition). Free online, no sign-up required.',
  path: '/tools/ocr-pdf',
});

export default function Page() { return (<><OCRPDFPage /><ToolHowTo slug="ocr-pdf" /></>); }
