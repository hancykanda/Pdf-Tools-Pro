import type { Metadata } from 'next';
import { ResourcesBrowser } from '@/components/public/ResourcesBrowser';
import { pageMetadata } from '@/lib/seo';
import { fetchResourcesInitialData } from '@/lib/publicInitialData';

export const metadata: Metadata = pageMetadata({
  title: 'TIE Books PDF Download for Primary and Secondary',
  description: 'Download free TIE books for primary and secondary school, in English and Swahili, by class and subject.',
  path: '/books',
});

export default async function BooksPage() {
  const initialData = await fetchResourcesInitialData('book');

  return (
    <>
      <ResourcesBrowser defaultCategory="book" title="TIE Books" hideTypeFilter initialData={initialData} />
    </>
  );
}
