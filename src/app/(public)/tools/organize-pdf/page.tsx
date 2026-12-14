import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import OrganizePdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Organize PDF Online Free',
  description: 'Drag pages into a new order, rotate, duplicate or delete them. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/organize-pdf',
});

export default function Page() { return (<><OrganizePdfPage /><ToolHowTo slug="organize-pdf" /></>); }
