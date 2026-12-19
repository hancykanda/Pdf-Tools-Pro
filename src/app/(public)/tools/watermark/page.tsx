import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import WatermarkPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Add Watermark to PDF — Free Online',
  description: 'Add text or image watermarks to PDF pages. Free online, no sign-up required.',
  path: '/tools/watermark',
});

export default function Page() { return (<><WatermarkPage /><ToolHowTo slug="watermark" /></>); }
