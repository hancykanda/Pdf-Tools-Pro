import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import WordToPdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Word to PDF Converter — Free Online',
  description: 'Convert Word documents (DOC, DOCX) to PDF format. Free online, no sign-up required.',
  path: '/tools/word-to-pdf',
});

export default function Page() { return (<><WordToPdfPage /><ToolHowTo slug="word-to-pdf" /></>); }
