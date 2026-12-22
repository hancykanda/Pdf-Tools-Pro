import type { Metadata } from 'next';
import { CvBreadcrumbs } from '@/components/cv/CvBreadcrumbs';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Credits and Licences',
  description:
    'Third-party credits for the CV tools: Reactive Resume (MIT licence) concepts used for adapted CV layouts, with the licence summary.',
  path: '/cv/about/credits',
});

const breadcrumbs = [
  { name: 'Home', path: '/' },
  { name: 'CV Tools', path: '/cv' },
  { name: 'Credits', path: '/cv/about/credits' },
];

export default function CvCreditsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-8">
      <CvBreadcrumbs items={breadcrumbs} />

      <header className="space-y-3">
        <h1 className="text-3xl font-bold text-brand-dark">Credits and licences</h1>
        <p className="text-gray-700">
          Some CV layouts in ZevPdf are adapted from open-source CV designs. This page lists the
          upstream project, its licence, and where the full notice lives.
        </p>
      </header>

      <section aria-labelledby="credits-reactive-resume" className="space-y-3">
        <h2 id="credits-reactive-resume" className="text-xl font-semibold text-brand-dark">
          Reactive Resume
        </h2>
        <p className="text-gray-700">
          Layout concepts (including the Azurill, Onyx and Ditto styles) are adapted from Reactive
          Resume, an open-source resume builder. Copyright (c) 2026 Amruth Pillai.
        </p>
        <p className="text-gray-700">
          Project page:{' '}
          <a
            href="https://github.com/Reactive-Resume/reactive-resume"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            github.com/Reactive-Resume/reactive-resume
          </a>
        </p>
      </section>

      <section aria-labelledby="credits-license" className="space-y-3">
        <h2 id="credits-license" className="text-xl font-semibold text-brand-dark">
          MIT licence (summary)
        </h2>
        <p className="text-gray-700">
          Reactive Resume is released under the MIT licence. You may use, copy, modify, merge,
          publish, distribute, sublicense and sell copies of the software, provided the copyright
          notice and this permission notice are included in all copies or substantial portions of
          it. The software is provided “as is”, without warranty of any kind.
        </p>
        <p className="text-gray-700">
          The full licence text and copyright notice are in the NOTICE file of this project, and
          upstream at{' '}
          <a
            href="https://github.com/Reactive-Resume/reactive-resume/blob/main/LICENSE"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            the Reactive Resume LICENSE file
          </a>
          .
        </p>
      </section>
    </div>
  );
}
