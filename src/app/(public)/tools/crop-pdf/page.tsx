import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import CropPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Crop PDF — Trim PDF Pages Free Online',
  description: 'Crop PDF pages to remove margins, white space, or unwanted areas. Free online, no sign-up required.',
  path: '/tools/crop-pdf',
});

export default function Page() { return (<><CropPdfPage /><ToolHowTo slug="crop-pdf" /></>); }
