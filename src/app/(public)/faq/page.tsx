import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Frequently Asked Questions', description: 'Answers about ZevPdf PDF tools, past paper downloads, study notes, accounts and daily download limits.', path: '/faq' });

import Link from 'next/link';
import { ArrowLeft, HelpCircle } from 'lucide-react';

const faqs = [
  {
    q: 'Are my files safe when using the PDF tools?',
    a: 'Your files are sent to ZevPdf only to complete the task you request. They are processed for that job and are not kept afterwards. Guests have a daily download allowance; signing in increases it.',
  },
  {
    q: 'Do I need an account to download past papers?',
    a: 'No. You can browse and download past papers as a guest. Guests get a limited number of downloads per day; signing in increases your daily limit.',
  },
  {
    q: 'How do I find past papers for my class?',
    a: 'Open the Past Papers page, choose your class and subject from the dropdowns, and the matching papers will appear 15 at a time with pagination controls.',
  },
  {
    q: 'Do you have notes and books for Form 5 and 6?',
    a: 'Yes. Our Notes section includes advanced level (Form 5 and 6) notes, secondary (Form 1-4) notes, TIE books and literature readings. Visit the Notes page to browse by level and subject.',
  },
  {
    q: 'Are the past papers and notes free?',
    a: 'Yes. The past papers, notes and books we host are free to view and download. Some premium AI-powered teacher tools require a paid plan, but the core library is free.',
  },
  {
    q: 'Which browsers are supported?',
    a: 'ZevPdf works on all modern browsers including Chrome, Firefox, Safari and Edge. We recommend keeping your browser up to date for the best experience.',
  },
  {
    q: 'Can I use ZevPdf on my phone?',
    a: 'Yes. The site is responsive and works on phones and tablets as well as desktop computers.',
  },
  {
    q: 'How can I contact you?',
    a: 'Visit our Contact page to reach our support team. We aim to respond to all enquiries within 24-48 hours.',
  },
];

export default function FAQPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <Link href="/" className="inline-flex min-h-10 items-center gap-2 py-2 text-sm font-semibold text-gray-500 hover:text-brand-red transition-all group">
          <ArrowLeft className="w-4 h-4 transform group-hover:-translate-x-1 transition-transform" />
          <span>Back to Home</span>
        </Link>
      </div>

      <div className="text-center mb-12">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-red-50 text-brand-red rounded-xl mb-4">
          <HelpCircle className="w-6 h-6" />
        </div>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-brand-dark mb-4">
          Frequently Asked Questions
        </h1>
        <p className="text-gray-500 max-w-2xl mx-auto">
          Everything you need to know about ZevPdf, our past papers, notes and PDF tools.
        </p>
      </div>

      <h2 className="font-display font-bold text-xl text-brand-dark mb-5">Questions and answers</h2>
      <div className="space-y-3">
        {faqs.map((faq, idx) => (
          <div key={idx} className="bg-white border border-gray-200/80 rounded-2xl overflow-hidden transition-all shadow-sm">
            <div className="p-5">
              <h3 className="font-display font-bold text-sm text-brand-dark mb-2">{faq.q}</h3>
              <p className="text-gray-500 text-xs sm:text-sm leading-relaxed">{faq.a}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-12 text-center">
        <p className="text-gray-500 text-sm mb-4">Still have questions? We are here to help.</p>
        <Link href="/contact" className="inline-flex items-center gap-2 px-6 py-3 bg-brand-red text-white font-semibold rounded-xl hover:bg-red-700 transition-colors shadow-lg shadow-red-500/10">
          Contact Support
        </Link>
      </div>
    </div>
  );
}