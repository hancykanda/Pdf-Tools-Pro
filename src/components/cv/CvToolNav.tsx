import type { CvCountry, CvLocale } from '@/lib/cv/countries';
import type { CvTool } from '@/lib/cv/urls';

/** Tool tabs removed by owner request (2026-12-24). Kept as a no-op so existing
 *  page imports remain valid without rendering any navigation tabs. */
export function CvToolNav(_props: {
  country?: CvCountry;
  locale?: CvLocale;
  current?: CvTool;
  className?: string;
}) {
  return null;
}
