import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import RotatePdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Rotate PDF — Rotate PDF Pages Free Online',
  description: 'Rotate PDF pages by 90°, 180°, or 270°. Free online, no sign-up required.',
  path: '/tools/rotate-pdf',
});

export default function Page() { return (<><RotatePdfPage /><ToolHowTo slug="rotate-pdf" /></>); }
