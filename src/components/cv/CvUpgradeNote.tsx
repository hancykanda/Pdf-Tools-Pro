import Link from 'next/link';
import { type CvLocale } from '@/lib/cv/countries';
import { cvUi } from '@/lib/cv/locales';

/** Premium gating copy. Links to /upgrade (existing ClickPesa/Snippe flow). */
export function CvUpgradeNote({
  locale = 'en',
  feature,
  className = '',
}: {
  locale?: CvLocale;
  /** Optional feature name shown in bold before the note, e.g. "DOCX export". */
  feature?: string;
  className?: string;
}) {
  const ui = cvUi(locale);
  return (
    <div
      className={`flex flex-col gap-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <p>
        {feature && <strong className="font-semibold">{feature}: </strong>}
        {ui.premium.note}
      </p>
      <Link
        href="/upgrade"
        className="inline-flex min-h-10 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-md bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800"
      >
        {ui.premium.cta}
      </Link>
    </div>
  );
}
