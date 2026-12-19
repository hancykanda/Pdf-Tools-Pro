import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import SignPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Sign PDF — Add Signature to PDF Free Online',
  description: 'Add electronic signatures to PDF documents. Free online, no sign-up required.',
  path: '/tools/sign-pdf',
});

export default function Page() { return (<><SignPdfPage /><ToolHowTo slug="sign-pdf" /></>); }
