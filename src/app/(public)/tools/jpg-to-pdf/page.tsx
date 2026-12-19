import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import JpgToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'JPG to PDF Converter — Free Online',
  description: 'Convert JPG, PNG, and other images to PDF. Free online, no sign-up required.',
  path: '/tools/jpg-to-pdf',
});

export default function Page() { return (<><JpgToPdfPage /><ToolHowTo slug="jpg-to-pdf" /></>); }
