import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolHowTo } from '@/components/seo/ToolHowTo';
import OrganizePdfPage from './ToolClient';

export const metadata: Metadata = pageMetadata({
  title: 'Organize PDF — Reorder & Delete Pages Free',
  description: 'Organize PDF pages visually. Free online, no sign-up required.',
  path: '/tools/organize-pdf',
});

export default function Page() { return (<><OrganizePdfPage /><ToolHowTo slug="organize-pdf" /></>); }
