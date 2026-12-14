import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import CompressPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Compress PDF Online Free',
  description: 'Reduce PDF file size while preserving quality. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/compress',
});

export default function Page() { return (<><CompressPage /><ToolHowTo slug="compress" /></>); }
