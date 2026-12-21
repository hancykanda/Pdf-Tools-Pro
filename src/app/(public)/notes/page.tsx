import type { Metadata } from 'next';
import { ResourcesBrowser } from '@/components/public/ResourcesBrowser';
import { pageMetadata } from '@/lib/seo';
import { fetchResourcesInitialData } from '@/lib/publicInitialData';

export const metadata: Metadata = pageMetadata({
  title: 'Free Study Notes and TIE Books, Form 1-6',
  description: 'Read TIE books, Form 1-6 study notes and literature readings. Filter by level, subject and medium.',
  path: '/notes',
});

export default async function NotesPage() {
  const initialData = await fetchResourcesInitialData('note');

  return (
    <>
      <ResourcesBrowser defaultCategory="note" title="Study Notes" hideTypeFilter initialData={initialData} />
    </>
  );
}
