import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import WatermarkPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Watermark PDF Online Free',
  description: 'Add text or image watermarks to PDFs. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/watermark',
});

export default function Page() { return (<><WatermarkPage /><ToolHowTo slug="watermark" /></>); }
