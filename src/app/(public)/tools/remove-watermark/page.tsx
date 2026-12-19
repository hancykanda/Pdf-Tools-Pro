import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import RemoveWatermarkPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Remove Watermark from PDF — Free Online',
  description: 'Remove watermarks from PDF pages. Free online, no sign-up required.',
  path: '/tools/remove-watermark',
});

export default function Page() { return (<><RemoveWatermarkPage /><ToolHowTo slug="remove-watermark" /></>); }
