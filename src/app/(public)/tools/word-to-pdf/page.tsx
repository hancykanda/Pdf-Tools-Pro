import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import WordToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Word to PDF Online Free',
  description: 'Convert Word documents to PDF format. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/word-to-pdf',
});

export default function Page() { return (<><WordToPdfPage /><ToolHowTo slug="word-to-pdf" /></>); }
