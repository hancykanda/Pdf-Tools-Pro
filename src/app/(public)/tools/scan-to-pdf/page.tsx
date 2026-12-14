import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ScanToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Scan to PDF Online Free',
  description: 'Turn photos and scans into a clean PDF document. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/scan-to-pdf',
});

export default function Page() { return (<><ScanToPdfPage /><ToolHowTo slug="scan-to-pdf" /></>); }
