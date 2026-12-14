import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PdfToPowerpointPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PDF to PowerPoint Online Free',
  description: 'Convert PDF to PowerPoint presentations. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/pdf-to-powerpoint',
});

export default function Page() { return (<><PdfToPowerpointPage /><ToolHowTo slug="pdf-to-powerpoint" /></>); }
