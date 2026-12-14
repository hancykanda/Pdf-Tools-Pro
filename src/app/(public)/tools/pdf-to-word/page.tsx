import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToWordPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to Word PDF Online Free',
  description: 'Convert a PDF into an editable Word (.docx) document. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/pdf-to-word',
});

export default function Page() { return (<><PdfToWordPage /><ToolHowTo slug="pdf-to-word" /></>); }
