import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import TranslatePDFPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Translate PDF Online Free',
  description: 'Translate PDF content to other languages. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/translate-pdf',
});

export default function Page() { return (<><TranslatePDFPage /><ToolHowTo slug="translate-pdf" /></>); }
