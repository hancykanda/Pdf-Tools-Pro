import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';
import { SearchBox } from '@/components/public/SearchBox';

export const metadata: Metadata = {
  ...pageMetadata({ title: 'Search Study Resources and PDF Tools', description: 'Search NECTA past papers, study notes, TIE books, book analyses and free PDF tools on ZevPdf.', path: '/search' }),
  // Internal search results are thin and near-duplicate — keep them out of the index.
  robots: { index: false, follow: true },
};
export default function SearchPage() {
  return <SearchBox />;
}
