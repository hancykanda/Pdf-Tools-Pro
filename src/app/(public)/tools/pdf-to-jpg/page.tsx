import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import PdfToJpgPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to JPG PDF Online Free',
  description: 'Convert PDF pages to high-quality JPG or PNG images. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/pdf-to-jpg',
});

export default function Page() { return <PdfToJpgPage />; }
