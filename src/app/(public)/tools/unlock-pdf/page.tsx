import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import UnlockPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Unlock PDF Online Free',
  description: 'Remove password protection from a PDF you have the password for. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/unlock-pdf',
});

export default function Page() { return (<><UnlockPdfPage /><ToolHowTo slug="unlock-pdf" /></>); }
