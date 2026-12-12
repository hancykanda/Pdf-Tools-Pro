import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import RedactPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Redact PDF Online Free',
  description: 'Draw black boxes over sensitive content — the text underneath is deleted, not just hidden. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/redact-pdf',
});

export default function Page() { return <RedactPdfPage />; }
