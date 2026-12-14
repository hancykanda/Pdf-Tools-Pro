import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PowerpointToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PowerPoint to PDF Online Free',
  description: 'Convert PowerPoint presentations to PDF. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/powerpoint-to-pdf',
});

export default function Page() { return (<><PowerpointToPdfPage /><ToolHowTo slug="powerpoint-to-pdf" /></>); }
