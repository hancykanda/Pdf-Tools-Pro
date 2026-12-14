import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import SignPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Sign PDF Online Free',
  description: 'Draw, type or upload your signature and drop it exactly where it belongs. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/sign-pdf',
});

export default function Page() { return (<><SignPdfPage /><ToolHowTo slug="sign-pdf" /></>); }
