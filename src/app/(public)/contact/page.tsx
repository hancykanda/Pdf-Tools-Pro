import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Contact Us', description: 'Get in touch with the ZevPdf team for questions about past papers, study notes, books or PDF tools.', path: '/contact' });

import { PageContainer, Section } from '@/components/layout/PageShell';

export default function ContactPage() {
  return (
    <PageContainer>
      <Section>
        <h1 className="font-display font-extrabold text-4xl text-[#450425] mb-6">Contact Us</h1>

        <p className="text-gray-600 text-lg leading-relaxed mb-4">
          Have questions? Reach out to our team.
        </p>

        <h2 className="font-medium text-gray-900 mb-3">Contact Information</h2>
        <ul className="space-y-2 text-gray-600 text-lg leading-relaxed">
          <li className="flex items-start">
            <svg className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7-7m0 0l7 7M5 10l7-7m0 0l7 7M9 16l7-7m0 0l7 7M13 10l7-7m-7 7h-7l7 7M9 16l-7 7m0 0l-7 7M13 10l-7 7m7-7h7l-7-7m0 0l-7-7M5 18l7-7m0 0l7-7M9 16l-7-7m0 0l-7-7M13 10l-7-7m7 7h7l-7-7m0 0l-7-7" />
            </svg>
            <span className="ml-2">Email: <a href="mailto:support@zevpdf.com" className="text-brand-red hover:underline">support@zevpdf.com</a></span>
          </li>
          <li className="flex items-start">
            <svg className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7-7m0 0l7 7M5 10l7-7m0 0l7 7M9 16l7-7m0 0l7 7M13 10l7-7m-7 7h-7l7 7M9 16l-7 7m0 0l-7 7M13 10l-7 7m7-7h7l-7-7m0 0l-7-7" />
            </svg>
            <span className="ml-2">Location: ZevPdf Educative Tools, Online Platform</span>
          </li>
        </ul>

        <h2 className="font-medium text-gray-900 mb-3">Support Hours</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          Our support team is available to assist you Monday through Friday, 9:00 AM - 5:00 PM
          UTC. Please allow 24-48 hours for a response to email inquiries. weekend inquiries
          will be responded to on the next business day.
        </p>

        <h2 className="font-medium text-gray-900 mb-3">Social Media</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          Follow us for updates, tips, and educational content:
        </p>
        <div className="mt-2 flex gap-3">
          {/* Social media links would be added here */}
        </div>

        <div className="mt-8 p-4 bg-slate-50 rounded-lg text-sm">
          <p className="text-gray-600">
            We value your feedback! If you have any suggestions or comments about ZevPdf, please
            don't hesitate to reach out to us at
            <a href="mailto:feedback@zevpdf.com" className="text-brand-red hover:underline">feedback@zevpdf.com</a>.
          </p>
        </div>
      </Section>
    </PageContainer>
  );
}