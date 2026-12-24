import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({ title: 'Disclaimer', description: 'Disclaimer about the accuracy and use of past papers, study notes, TIE books and tools on ZevPdf.', path: '/disclaimer' });

import { PageContainer, Section } from '@/components/layout/PageShell';

export default function DisclaimerPage() {
  return (
    <PageContainer>
      <Section>
        <h1 className="font-display font-extrabold text-3xl text-[#450425] mb-6 sm:text-4xl">Disclaimer</h1>
        <div className="space-y-5 text-gray-600 text-lg leading-relaxed">
          <p>
            The information and materials provided on ZevPdf are for general educational and
            informational purposes only. While we strive to ensure that our past papers, notes,
            books and tools are accurate and up to date, we make no guarantees about their
            completeness or suitability for any particular purpose.
          </p>
          <h2 className="font-bold text-gray-900 text-xl">Educational materials</h2>
          <p>
            Past papers, notes and books hosted on ZevPdf are provided as study aids. They are
            not official examination materials unless stated otherwise. Always verify important
            information against official sources such as NECTA or the Tanzania Institute of
            Education (TIE).
          </p>
          <h2 className="font-bold text-gray-900 text-xl">Third-party links</h2>
          <p>
            Our site may link to third-party websites. We are not responsible for the content,
            accuracy or availability of those external sites. The inclusion of a link does not
            imply endorsement.
          </p>
          <h2 className="font-bold text-gray-900 text-xl">Advertising</h2>
          <p>
            We may display advertisements from third-party advertising networks, including
            Google AdSense. These providers may use cookies to serve ads based on your interests.
            We do not control the content of advertisements displayed on our site.
          </p>
          <h2 className="font-bold text-gray-900 text-xl">Limitation of liability</h2>
          <p>
            ZevPdf is provided on an "as is" basis. To the fullest extent permitted by law,
            we disclaim liability for any loss or damage arising from the use of our site or
            the materials found on it.
          </p>
          <p>
            Questions about this disclaimer? Contact us through our{' '}
            <a href="/contact" className="text-brand-red hover:underline">Contact page</a>.
          </p>
        </div>
      </Section>
    </PageContainer>
  );
}