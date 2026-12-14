import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import RemoveWatermarkPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Remove PDF Watermark Online Free',
  description: 'Strip logos and watermarks from your PDF or image. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/remove-watermark',
});

export default function Page() { return (<><RemoveWatermarkPage /><ToolHowTo slug="remove-watermark" /></>); }
