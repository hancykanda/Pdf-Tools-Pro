import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ProtectPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Protect PDF — Password Protect PDF Free',
  description: 'Add password protection and permissions to PDF files. Free online, no sign-up required.',
  path: '/tools/protect-pdf',
});

export default function Page() { return (<><ProtectPdfPage /><ToolHowTo slug="protect-pdf" /></>); }
