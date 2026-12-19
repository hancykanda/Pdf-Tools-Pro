import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import UnlockPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Unlock PDF — Remove PDF Password Free',
  description: 'Remove password protection from PDF files. Free online, no sign-up required.',
  path: '/tools/unlock-pdf',
});

export default function Page() { return (<><UnlockPdfPage /><ToolHowTo slug="unlock-pdf" /></>); }
