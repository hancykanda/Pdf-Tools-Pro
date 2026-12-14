import type { Metadata } from 'next';
import Link from 'next/link';
import { ResourcesBrowser } from '@/components/public/ResourcesBrowser';
import { pageMetadata } from '@/lib/seo';
import { prisma } from '@/lib/prisma';
import { fetchResourcesInitialData } from '@/lib/publicInitialData';
import { LangSetter } from '@/components/seo/LangSetter';

export const metadata: Metadata = pageMetadata({
  title: 'Uchambuzi wa Vitabu: Tamthiliya, Riwaya, Ushairi',
  description: 'Uchambuzi wa tamthiliya, riwaya na ushairi kwa wanafunzi wa sekondari. Soma mtandaoni.',
  path: '/books-analysis',
});

export default async function BooksAnalysisPage() {
  const initialData = await fetchResourcesInitialData('book_analysis');
  const items = await prisma.resource.findMany({
    where: { published: true, category: 'book_analysis' },
    select: { id: true, title: true },
    orderBy: { title: 'asc' },
    take: 200,
  }).catch(() => []);

  return (
    <>
      <LangSetter lang="sw" />
      <section className="bg-white border-b border-gray-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <h2 className="font-display font-extrabold text-2xl text-[#450425] mb-4">Uchambuzi wa vitabu</h2>
          <ul className="grid gap-2 sm:grid-cols-2 text-sm">
            {items.map((item) => (
              <li key={item.id}>
                <Link href={`/notes/${item.id}`} className="text-gray-700 hover:text-[#450425] hover:underline">{item.title}</Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <ResourcesBrowser defaultCategory="book_analysis" title="Uchambuzi wa Vitabu — Books Analysis" analysisMode hideTypeFilter initialData={initialData} />
    </>
  );
}
