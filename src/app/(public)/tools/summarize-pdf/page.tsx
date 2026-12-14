import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import AISummarizerPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'AI PDF Summarizer Online Free',
  description: 'Generate concise summaries of PDF content using AI. Process files through ZevPdf with a daily guest download allowance; sign in for a higher limit.',
  path: '/tools/summarize-pdf',
});

export default function Page() { return (<><AISummarizerPage /><ToolHowTo slug="summarize-pdf" /></>); }
