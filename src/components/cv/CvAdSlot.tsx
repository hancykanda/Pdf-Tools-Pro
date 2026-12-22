import type { ComponentProps } from 'react';
import { AdSlot } from '@/components/layout/AdSlot';

/**
 * Ad slot for CV pages.
 *
 * ONLY render on hub, template, guide and interview pages. Never render inside
 * an editor, a tool, a checker, the photo resizer or the organizer.
 */
export function CvAdSlot(props: ComponentProps<typeof AdSlot>) {
  return <AdSlot {...props} />;
}
