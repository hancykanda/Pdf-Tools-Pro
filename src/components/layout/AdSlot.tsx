/**
 * Reserved advertising space.
 *
 * This is an empty placeholder — it intentionally contains no ad code. Once
 * the site is approved for AdSense, drop the `<ins className="adsbygoogle" />`
 * unit (and its `adsbygoogle.push({})` call) inside this component.
 */
type AdSlotProps = {
  /** Standard ad format used to size the reserved box. */
  format?: 'banner' | 'responsive' | 'rectangle';
  label?: string;
  className?: string;
};

const sizes: Record<NonNullable<AdSlotProps['format']>, string> = {
  banner: 'h-[90px] sm:h-[100px]',
  responsive: 'h-[250px] sm:h-[280px]',
  rectangle: 'h-[250px] w-full sm:w-[300px]',
};

export function AdSlot({
  format = 'responsive',
  label = 'Advertisement',
  className = '',
}: AdSlotProps) {
  return (
    <div
      data-ad-slot="placeholder"
      role="complementary"
      aria-label={label}
      className={`flex items-center justify-center border border-dashed border-gray-300 bg-white/60 text-xs font-medium uppercase tracking-widest text-gray-500 ${sizes[format]} mx-auto w-full max-w-5xl ${className}`}
    >
      {label}
    </div>
  );
}
