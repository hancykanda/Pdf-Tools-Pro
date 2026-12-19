import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import RedactPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Redact PDF — Black Out Text Free Online',
  description: 'Permanently remove sensitive text and images from PDFs. Free online, no sign-up required.',
  path: '/tools/redact-pdf',
});

export default function Page() { return (<><RedactPdfPage /><ToolHowTo slug="redact-pdf" /></>); }
