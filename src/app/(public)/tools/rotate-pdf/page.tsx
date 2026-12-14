import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import RotatePdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Rotate PDF Online Free',
  description: 'Rotate PDF pages to any angle. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/rotate-pdf',
});

export default function Page() { return (<><RotatePdfPage /><ToolHowTo slug="rotate-pdf" /></>); }
