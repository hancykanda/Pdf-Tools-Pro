import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'About ZevPdf', description: 'Learn about ZevPdf: free PDF tools, NECTA past papers, study notes and TIE books for Tanzanian students and teachers.', path: '/about' });

import { PageContainer, Section } from '@/components/layout/PageShell';

export default function AboutPage() {
  return (
    <PageContainer>
      <Section>
        <h1 className="font-display font-extrabold text-3xl text-[#450425] mb-6 sm:text-4xl">About ZevPdf</h1>
        <div className="space-y-5 text-gray-600 text-lg leading-relaxed">
          <p>
            ZevPdf is a free online document platform built for students, teachers and professionals
            in Tanzania and beyond. We bring together three things in one place: a complete set of
            browser-based PDF tools, a large library of past papers, and free study notes and books.
          </p>
          <h2 className="font-bold text-gray-900 text-xl">What we offer</h2>
          <ul className="list-disc list-inside space-y-2 ml-2">
            <li><strong>Free PDF tools</strong> — merge, split, compress, convert, edit, sign and more. Files are sent to ZevPdf for processing and are not kept after the task finishes.</li>
            <li><strong>Past papers</strong> — NECTA past papers for Form 1 through Form 6 and Standard 7, organised by class, subject and year, with marking schemes where available.</li>
            <li><strong>Notes and books</strong> — TIE books, advanced level notes, secondary notes and literature readings, organised so you can find the right material for your level.</li>
          </ul>
          <h2 className="font-bold text-gray-900 text-xl">Our mission</h2>
          <p>
            Our mission is to make quality educational materials and practical document tools
            accessible to everyone, without paywalls or complicated sign-ups. Whether you are
            revising for exams, preparing lesson plans or handling everyday document tasks,
            ZevPdf is designed to be simple, fast and free to use.
          </p>
          <h2 className="font-bold text-gray-900 text-xl">Privacy first</h2>
          <p>
            We take privacy seriously. Our PDF tools process your files on our servers only for
            the task you request and do not keep them afterwards. For papers, notes and books that we host, we
            clearly label downloads and keep your usage data minimal.
          </p>
          <p>
            Have a question or suggestion? Visit our <a href="/contact" className="text-brand-red hover:underline">Contact page</a>.
          </p>
        </div>
      </Section>
    </PageContainer>
  );
}