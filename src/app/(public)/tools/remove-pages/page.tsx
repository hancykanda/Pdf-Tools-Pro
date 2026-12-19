import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import RemovePagesPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Remove Pages from PDF — Free Online',
  description: "Delete the pages you don't need and keep the rest of the document.",
  path: '/tools/remove-pages',
});

export default function Page() { return (<><RemovePagesPage /><ToolHowTo slug="remove-pages" /></>); }
