import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import EditPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Edit PDF — Free Online PDF Editor',
  description: 'Edit PDF text, images, and annotations directly in the browser. Free online, no sign-up required.',
  path: '/tools/edit-pdf',
});

export default function Page() { return (<><EditPdfPage /><ToolHowTo slug="edit-pdf" /></>); }
