import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import TranslatePDFPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Translate PDF with AI — Free Online',
  description: 'Translate PDF documents to 100+ languages while preserving layout, formatting, images, and tables. Free online, no sign-up required.',
  path: '/tools/translate-pdf',
});

export default function Page() { return (<><TranslatePDFPage /><ToolHowTo slug="translate-pdf" /></>); }
