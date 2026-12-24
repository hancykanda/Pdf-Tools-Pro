import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Terms of Service', description: "Terms governing the use of ZevPdf's free PDF tools, past papers, study notes and paid teacher workspace.", path: '/terms' });

import { PageContainer, Section } from '@/components/layout/PageShell';

export default function TermsPage() {
  return (
    <PageContainer>
      <Section>
        <h1 className="font-display font-extrabold text-3xl text-[#450425] mb-6 sm:text-4xl">Terms of Service</h1>

        <p className="text-gray-600 text-lg leading-relaxed mb-4">
          Last updated: January 1, 2026
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">1. Acceptance of Terms</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          These Terms of Service ("Terms") govern your use of ZevPdf (the "Service"),
          operated by ZevPdf. By accessing and using the Service, you agree to be bound
          by these Terms. If you disagree with any part of the Terms, you may not access
          the Service.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">2. License Grant</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          Permission is granted to temporarily download one copy of the materials
          (information or software) on ZevPdf's website for personal, non-commercial
          transient viewing only. This is the grant of a license, not a transfer of title,
          and under this license you may not: modify or copy the materials; use the materials
          for any commercial purpose, or for public display (commercial or non-commercial);
          attempt to reverse engineer any software contained on ZevPdf's website; remove any
          copyright or other proprietary notations from the materials; or transfer the materials
          to another person or "mirror" the materials on any other server. This license shall
          automatically terminate if you violate any of these restrictions and may be terminated
          by ZevPdf at any time. Upon terminating your viewing rights, you must destroy any
          downloaded materials in your possession whether printed or electronic.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">3. Intellectual Property</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          Unless otherwise stated, ZevPdf and/or its licensors own the intellectual property
          rights for all material on ZevPdf. All intellectual property rights are reserved.
          You must not: republish material from ZevPdf (including republicification on another
          website); sell, sub-license, or/and commercialize material from ZevPdf; reproduce,
          duplicate, copy or redistribute material from ZevPdf. ZevPdf reserves all rights not
          expressly granted in these Terms.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">4. User Generated Content</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          In these Terms, "User Generated Content" means material of any kind that is posted
          on the Service by users or on behalf of users. You agree not to post any User Generated
          Content that is defamatory, obscene, offensive, or otherwise illegal. ZevPdf reserves
          the right to remove any User Generated Content from the Service at any time without
          notice and shall be under no liability to you for doing so. You retain ownership of
          your User Generated Content, but by posting it you grant ZevPdf a non-exclusive,
          royalty-free, worldwide license to use, reproduce, modify, adapt, publish, translate,
          distribute, create derivative works from, and publicly display such content, subject
          to the terms of your posted content.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">5. Links to Third-Party Sites</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          We may contain links to third-party websites that are not provided or maintained by
          ZevPdf. Please note that we do not guarantee the accuracy of material at those websites
          and we are not responsible for the content. Use of third-party websites is at your own
          risk. We do not endorse or guarantee the offerings of any third-party websites.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">6. Termination</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          ZevPdf may terminate your access to the Service immediately, without prior notice or
          liability, for any reason whatsoever, including without limitation if you breach the
          Terms of Service. Upon termination, your right to use the Service will immediately
          cease. If you wish to terminate these Terms, you may simply discontinue using the Service.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">7. Disclaimer</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          The Service is provided on an "AS IS" and "AS AVAILABLE" basis without warranties of
          any kind, either express or implied. ZevPdf and its licensors make no representations
          about the accuracy, reliability, or completeness of the use of the materials on their
          Service. If the materials or software on ZevPdf's Service contain errors, ZevPdf makes
          no warranty or representation about the accuracy, reliability, or completeness thereof.
        </p>

        <h2 className="mt-8 mb-3 text-lg font-bold text-gray-900">8. Limitation of Liability</h2>
        <p className="text-gray-600 text-lg leading-relaxed">
          In no event shall ZevPdf or its suppliers be liable for any damages (including, without
          limitation, loss of data, lost profits, or business interruption) arising out of the
          use or inability to use the materials on ZevPdf's Service, even if ZevPdf or a ZevPdf
          authorized representative has been notified orally or in writing of the possibility of
          such damages. Because some jurisdictions prohibit limitation of warranties or
          liability, these limitations may not apply to you.
        </p>

        <div className="mt-8 p-4 bg-slate-50 rounded-lg text-sm">
          <p className="text-gray-600">
            If you have any questions about these Terms, please contact us at{' '}
            <a href="/contact" className="text-brand-red hover:underline">contact@zevpdf.com</a>.
          </p>
        </div>
      </Section>
    </PageContainer>
  );
}