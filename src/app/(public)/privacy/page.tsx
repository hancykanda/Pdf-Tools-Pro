import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Privacy Policy', description: 'How ZevPdf handles your data, files, cookies and downloads across our PDF tools and study resources.', path: '/privacy' });

import { PageContainer, Section } from '@/components/layout/PageShell';

export default function PrivacyPage() {
  return (
    <PageContainer>
      <Section>
        <h1 className="font-display font-extrabold text-3xl text-[#450425] mb-6 sm:text-4xl">Privacy Policy</h1>

        <p className="text-gray-600 text-lg leading-relaxed mb-4">
          Last updated: January 1, 2026
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">1. Information We Collect</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          ZevPdf may collect certain information when you use our Service, including but not
          limited to: Account information (name, email address) when you create an account;
          Usage data (IP address, browser type, pages visited, time spent on pages); Cookies
          and tracking technologies used to track activity on the Service; Payment information
          if you purchase a premium service; Content you voluntarily provide when uploading or
          sharing files through the Service.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">2. How We Use Your Information</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          We may use the information we collect for various purposes, including: to operate and
          maintain our Service; to provide you with personalized experience; to analyze how the
          Service is used; to detect, prevent, and address security and technical issues; to
          send you administrative emails, newsletters, or promotional materials; to process
          payments and orders; to enforce these Terms of Service; and to improve our products,
          services, and marketing efforts.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">3. Information Sharing</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          We may share your information with: service providers who perform functions on our
          behalf (such as hosting, maintenance, payment processing); business partners for
          co-branded or joint offerings; legal requirements or similar requests (such as law
          enforcement requests, court orders, or subpoenas); to protect the rights, property,
          or safety of ZevPdf, our users, or others; with your prior consent. We do not sell
          your personal information to third parties.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">4. Data Security</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          The security of your data is important to us. We follow generally accepted standards
          to protect your personal information. We restrict access to personal information to
          employees who need it to perform their specific job functions. We may store your
          information on servers located in various locations. However, no method of transmission
          over the internet or electronic storage is 100% secure, and we cannot guarantee absolute
          security. You are encouraged to take additional steps to protect your personal data.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">5. Your Rights</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          You have the right to access, correct, or delete your personal information. You may
          also request that we restrict or object to the processing of your data. Certain
          jurisdictions may also give you the right to data portability. Please contact us to
          exercise these rights. We will respond to your request within a reasonable timeframe.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">6. Cookies</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          We use cookies to enhance your browsing experience. You can choose to accept or decline
          cookies. Most web browsers are set to accept cookies by default, but you can modify your
          browser settings to refuse cookies if you prefer. Please visit our Cookie Notice for
          more information about how we use cookies.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">7. International Data Transfers</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          Your information may be transferred to, and maintained on, computers located outside
          of your state, province, country, or other governmental jurisdiction where the data
          protection laws may differ from those of your jurisdiction. If you are located outside
          the United States and choose to provide information to us, please note that we transfer
          the data to the United States and process it there.
        </p>

        <div className="mt-8 p-4 bg-slate-50 rounded-lg text-sm">
          <p className="text-gray-600">
            If you have any questions about this Privacy Policy, please contact us at{' '}
            <a href="/contact" className="text-brand-red hover:underline">contact@zevpdf.com</a>.
          </p>
        </div>
      </Section>
    </PageContainer>
  );
}