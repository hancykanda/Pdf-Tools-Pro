import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import PowerpointToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'PowerPoint to PDF Converter — Free Online',
  description: 'Convert PowerPoint presentations (PPT, PPTX) to PDF. Free online, no sign-up required.',
  path: '/tools/powerpoint-to-pdf',
});

export default function Page() { return (<><PowerpointToPdfPage /><ToolHowTo slug="powerpoint-to-pdf" /></>); }
