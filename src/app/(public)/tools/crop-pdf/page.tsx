import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import CropPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Crop PDF Online Free',
  description: 'Crop margins and adjust page boundaries in PDFs. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/crop-pdf',
});

export default function Page() { return <CropPdfPage />; }
