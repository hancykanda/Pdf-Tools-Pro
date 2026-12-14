'use client';

import type { ReactNode } from 'react';

/** Contact link that records a lead click for the owner's analytics. */
export function TrackedContact({
  slug,
  href,
  external,
  children,
}: {
  slug: string;
  href: string;
  external?: boolean;
  children: ReactNode;
}) {
  function track() {
    fetch(`/api/schools/${slug}/contact`, { method: 'POST' }).catch(() => {});
  }
  return (
    <a
      href={href}
      onClick={track}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    >
      {children}
    </a>
  );
}