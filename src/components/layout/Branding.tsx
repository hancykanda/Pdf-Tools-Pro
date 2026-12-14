'use client';

import * as React from 'react';

export type Branding = {
  siteName: string;
  siteTagline: string;
  siteLogoUrl: string;
  siteLogoLightUrl: string;
  siteLogoDarkUrl: string;
  sitePrimaryColor: string;
};

const DEFAULT_BRANDING: Branding = {
  siteName: 'ZevPdf',
  siteTagline: 'Pro Document Platform',
  siteLogoUrl: '',
  siteLogoLightUrl: '',
  siteLogoDarkUrl: '',
  sitePrimaryColor: '#5c0632',
};

const BrandingContext = React.createContext<Branding>(DEFAULT_BRANDING);

export function useBranding(): Branding {
  return React.useContext(BrandingContext);
}

export function BrandingProvider({
  initial,
  children,
}: {
  initial?: Partial<Branding>;
  children: React.ReactNode;
}) {
  const [branding, setBranding] = React.useState<Branding>({ ...DEFAULT_BRANDING, ...initial });
  // When the server already provided branding (e.g. the public layout renders
  // it), we do not refetch on mount — this avoids the wordmark → logo flash.
  const hasServerBranding = React.useRef(initial != null);

  React.useEffect(() => {
    if (hasServerBranding.current) return;
    let cancelled = false;
    fetch('/api/public/branding')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setBranding({ ...DEFAULT_BRANDING, ...data });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  return <BrandingContext.Provider value={branding}>{children}</BrandingContext.Provider>;
}
