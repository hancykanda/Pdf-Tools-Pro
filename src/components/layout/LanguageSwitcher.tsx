'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LANGS, LANG_LABELS, langFromCookie, tr, type Lang } from '@/lib/i18n';

/** Reads the language cookie and exposes translated UI chrome. */
export function useLang() {
  const [lang, setLang] = useState<Lang>('en');
  useEffect(() => {
    const m = document.cookie.match(/(?:^|;\s*)zv_lang=([^;]+)/);
    setLang(langFromCookie(m?.[1]));
  }, []);
  return { lang, t: (key: string) => tr(lang, key) };
}

/** Visible selector: label + full language names (not cryptic codes). */
export function LanguageSwitcher() {
  const router = useRouter();
  const { lang, t } = useLang();

  function change(next: string) {
    document.cookie = `zv_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  }

  return (
    <label className="flex items-center gap-1.5 text-xs text-[#6b5663]" aria-label={t('ui.language')}>
      <span className="font-semibold">{t('ui.language')}:</span>
      <select
        value={lang}
        onChange={(e) => change(e.target.value)}
        className="rounded-md border border-[#dcc3cf] bg-white px-2 py-1 text-xs font-semibold"
      >
        {LANGS.map((l) => <option key={l} value={l}>{LANG_LABELS[l]}</option>)}
      </select>
    </label>
  );
}
