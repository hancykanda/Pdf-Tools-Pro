'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LANGS, LANG_LABELS, langFromCookie, tr, type Lang } from '@/lib/i18n';

function setLangCookie(next: string) {
  document.cookie = `zv_lang=${next}; path=/; max-age=31536000; SameSite=Lax`;
}

/** Reads the language cookie and exposes translated UI chrome. */
export function useLang() {
  const [lang, setLang] = useState<Lang>('en');
  useEffect(() => {
    const m = document.cookie.match(/(?:^|;\s*)zv_lang=([^;]+)/);
    setLang(langFromCookie(m?.[1]));
  }, []);
  return { lang, t: (key: string) => tr(lang, key) };
}

/** Compact icon-only language picker for the mobile header. */
export function LanguageSwitcherIcon() {
  const router = useRouter();
  const { lang, t } = useLang();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (!(e.target as HTMLElement).closest('[data-zv-lang-icon]')) setOpen(false);
    }
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [open]);

  function change(next: string) {
    setLangCookie(next);
    setOpen(false);
    router.refresh();
  }

  return (
    <div className="relative" data-zv-lang-icon>
      <button
        type="button"
        aria-label={t('ui.language')}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[#5c0632] transition hover:bg-[#fbf2f5]"
      >
        <GlobeIcon />
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-1 w-44 overflow-hidden rounded-xl border border-[#ecd8e1] bg-white py-1 shadow-lg" role="menu" aria-label={t('ui.language')}>
          {LANGS.map((l) => (
            <button
              key={l}
              type="button"
              role="menuitem"
              onClick={() => change(l)}
              className={`flex min-h-10 w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left text-sm font-medium transition hover:bg-[#fbf2f5] ${l === lang ? 'bg-[#fbf2f5] font-bold text-[#5c0632]' : 'text-[#3a2030]'}`}
            >
              {LANG_LABELS[l]}
              {l === lang && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function GlobeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9S14.5 18.4 12 21c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z" />
    </svg>
  );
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
        className="min-h-10 cursor-pointer rounded-md border border-[#dcc3cf] bg-white px-2 py-2 text-sm font-semibold"
      >
        {LANGS.map((l) => <option key={l} value={l}>{LANG_LABELS[l]}</option>)}
      </select>
    </label>
  );
}
