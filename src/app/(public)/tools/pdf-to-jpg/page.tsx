import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToJpgPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to JPG Converter — Free Online',
  description: 'Convert PDF pages to high-quality JPG images. Free online, no sign-up required.',
  path: '/tools/pdf-to-jpg',
});

export default function Page() { return (<><PdfToJpgPage /><ToolHowTo slug="pdf-to-jpg" /></>); }
