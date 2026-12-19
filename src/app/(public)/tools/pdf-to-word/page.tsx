import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToWordPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to Word Converter — Free Online',
  description: 'Convert PDF files to editable Word documents (DOCX). Free online, no sign-up required.',
  path: '/tools/pdf-to-word',
});

export default function Page() { return (<><PdfToWordPage /><ToolHowTo slug="pdf-to-word" /></>); }
