import { Crown } from 'lucide-react';
import { type CvLocale } from '@/lib/cv/countries';
import { cvUi } from '@/lib/cv/locales';

export function CvPremiumBadge({ locale = 'en', className = '' }: { locale?: CvLocale; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 ${className}`}
    >
      <Crown className="size-3" aria-hidden="true" />
      {cvUi(locale).premium.badge}
    </span>
  );
}
