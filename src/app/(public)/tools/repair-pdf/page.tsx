import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import RepairPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Repair PDF — Fix Corrupted PDF Free Online',
  description: 'Fix corrupted or damaged PDF files. Free online, no sign-up required.',
  path: '/tools/repair-pdf',
});

export default function Page() { return (<><RepairPdfPage /><ToolHowTo slug="repair-pdf" /></>); }
