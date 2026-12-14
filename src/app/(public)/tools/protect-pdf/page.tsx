import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ProtectPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Protect PDF Online Free',
  description: 'Encrypt a PDF with AES-256 password protection and usage permissions. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/protect-pdf',
});

export default function Page() { return (<><ProtectPdfPage /><ToolHowTo slug="protect-pdf" /></>); }
