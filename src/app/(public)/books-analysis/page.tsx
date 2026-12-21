import type { Metadata } from 'next';
import { ResourcesBrowser } from '@/components/public/ResourcesBrowser';
import { pageMetadata } from '@/lib/seo';
import { fetchResourcesInitialData } from '@/lib/publicInitialData';

export const metadata: Metadata = pageMetadata({
  title: 'Books Analysis: Plays, Novels and Poetry',
  description: 'Literature analysis of plays, novels and poetry for secondary school students. Read online.',
  path: '/books-analysis',
});

export default async function BooksAnalysisPage() {
  const initialData = await fetchResourcesInitialData('book_analysis');

  return (
    <>
      <ResourcesBrowser defaultCategory="book_analysis" title="Books Analysis" analysisMode hideTypeFilter initialData={initialData} />
    </>
  );
}
