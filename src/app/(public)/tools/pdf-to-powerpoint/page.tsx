import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToPowerpointPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to PowerPoint Converter — Free Online',
  description: 'Convert PDF files to editable PowerPoint presentations (PPTX). Free online, no sign-up required.',
  path: '/tools/pdf-to-powerpoint',
});

export default function Page() { return (<><PdfToPowerpointPage /><ToolHowTo slug="pdf-to-powerpoint" /></>); }
