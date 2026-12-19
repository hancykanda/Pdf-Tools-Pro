import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import ScanToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Scan to PDF — Convert Scans to PDF Free',
  description: 'Create PDF from scanner or camera. Free online, no sign-up required.',
  path: '/tools/scan-to-pdf',
});

export default function Page() { return (<><ScanToPdfPage /><ToolHowTo slug="scan-to-pdf" /></>); }
