import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { ToolsDirectory } from '@/components/tools/ToolsDirectory';

export const metadata: Metadata = pageMetadata({
  title: 'Free PDF Tools',
  description: 'Merge, split, compress, convert, edit and sign PDFs online with ZevPdf’s free tool collection for students and teachers.',
  path: '/tools',
});

export default function ToolsPage() {
  return <ToolsDirectory />;
}
