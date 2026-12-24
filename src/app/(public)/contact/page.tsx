import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Contact Us', description: 'Get in touch with the ZevPdf team for questions about past papers, study notes, books or PDF tools.', path: '/contact' });

import { PageContainer, Section } from '@/components/layout/PageShell';
import { Mail, MapPin } from 'lucide-react';

export default function ContactPage() {
  return (
    <PageContainer>
      <Section>
        <h1 className="font-display font-extrabold text-3xl text-[#450425] mb-6 sm:text-4xl">Contact Us</h1>

        <p className="text-gray-600 text-lg leading-relaxed mb-4">
          Have questions? Reach out to our team.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">Contact Information</h2>
        <ul className="space-y-2 text-gray-600 text-lg leading-relaxed">
          <li className="flex items-start">
            <Mail className="mt-1.5 h-5 w-5 shrink-0 text-[#5c0632]" aria-hidden="true" />
            <span className="ml-2">Email: <a href="mailto:support@zevpdf.com" className="text-brand-red hover:underline">support@zevpdf.com</a></span>
          </li>
          <li className="flex items-start">
            <MapPin className="mt-1.5 h-5 w-5 shrink-0 text-[#5c0632]" aria-hidden="true" />
            <span className="ml-2">Location: ZevPdf Educative Tools, Online Platform</span>
          </li>
        </ul>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">Support Hours</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          Our support team is available to assist you Monday through Friday, 9:00 AM - 5:00 PM
          UTC. Please allow 24-48 hours for a response to email inquiries. weekend inquiries
          will be responded to on the next business day.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">Social Media</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          Follow us for updates, tips, and educational content:
        </p>
        <div className="mt-2 flex gap-3">
          {/* Social media links would be added here */}
        </div>

        <div className="mt-8 p-4 bg-slate-50 rounded-lg text-sm">
          <p className="text-gray-600">
            We value your feedback! If you have any suggestions or comments about ZevPdf, please
            don't hesitate to reach out to us at{' '}
            <a href="mailto:feedback@zevpdf.com" className="text-brand-red hover:underline">feedback@zevpdf.com</a>.
          </p>
        </div>
      </Section>
    </PageContainer>
  );
}