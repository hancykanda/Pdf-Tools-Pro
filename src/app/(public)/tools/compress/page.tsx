import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import CompressPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Compress PDF — Reduce PDF File Size Free Online',
  description: 'Reduce PDF file size while maintaining visual quality. Free online, no sign-up required.',
  path: '/tools/compress',
});

export default function Page() { return (<><CompressPage /><ToolHowTo slug="compress" /></>); }
