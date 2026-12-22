import type { Metadata } from 'next';
import Link from 'next/link';
import { JsonLd, breadcrumbJsonLd } from '@/components/seo/JsonLd';
import { cvUi } from '@/lib/cv/locales';
import { detectCvContext } from '@/lib/cv/detect';
import { readCvPreference, CV_PREF_COOKIE } from '@/lib/cv/urls';
import { headers, cookies } from 'next/headers';

export default async function ResultsLayout({ children }: { children: React.ReactNode }) {
  const [jar, reqHeaders] = await Promise.all([cookies(), headers()]);
  const pref = readCvPreference({} as Record<string, string>, jar.get(CV_PREF_COOKIE)?.value);
  const ctx = await detectCvContext(reqHeaders, { country: 'tz', locale: pref.locale ?? 'sw' });
  const ui = cvUi(ctx.locale);
  const title = ctx.locale === 'sw' ? 'Matokeo ya NECTA' : 'NECTA Results';

  return (
    <div className="min-h-screen bg-[#fdf9fb]">
      <JsonLd data={breadcrumbJsonLd([{ name: title, path: '/results' }])} />
      <div className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
          <Link href="/results" className="text-lg font-bold text-brand-dark">
            {title}
          </Link>
          <nav className="flex items-center gap-4 text-xs font-semibold text-[#5c0632]" aria-label="Results language">
            <Link href="?lang=sw" className={ctx.locale === 'sw' ? 'underline' : 'opacity-70'}>Kiswahili</Link>
            <Link href="?lang=en" className={ctx.locale === 'en' ? 'underline' : 'opacity-70'}>English</Link>
            <Link href="/jobs" className="hover:underline">{ui.hub.jobsLink}</Link>
          </nav>
        </div>
      </div>
      <main className="flex-grow">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>
    </div>
  );
}
