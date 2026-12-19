import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import AISummarizerPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Summarize PDF with AI — Free Online',
  description: 'Generate AI-powered summaries of PDF documents. Free online, no sign-up required.',
  path: '/tools/summarize-pdf',
});

export default function Page() { return (<><AISummarizerPage /><ToolHowTo slug="summarize-pdf" /></>); }
