'use client';

import { useEffect } from 'react';

/**
 * Sets the document language for pages whose visible content is Swahili.
 * The root <html lang> stays "en" for the rest of the site; this keeps the
 * correct language for browsers/screen readers on Swahili content without
 * introducing a second root layout (which would duplicate header/footer).
 */
export function LangSetter({ lang }: { lang: 'sw' | 'en' }) {
  useEffect(() => {
    document.documentElement.lang = lang;
    return () => {
      document.documentElement.lang = 'en';
    };
  }, [lang]);
  return null;
}
