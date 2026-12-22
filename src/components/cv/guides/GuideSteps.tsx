import type { ResolvedAjiraGuideStep } from '@/lib/cv-guides/content';

/**
 * The step-by-step reading block of an Ajira guide.
 *
 * Deliberately ad-free: these steps function as a tool (the reader follows them
 * while working in the portal), so no `CvAdSlot` may appear between steps.
 * Ads belong on the landing page / guide intro only, once the guide is published.
 */
export function GuideSteps({
  steps,
  imageCaption,
}: {
  steps: ResolvedAjiraGuideStep[];
  /** Localized caption shown under each screenshot. */
  imageCaption: string;
}) {
  return (
    <ol className="space-y-6">
      {steps.map((step, index) => (
        <li
          key={step.image}
          className="rounded-xl border border-gray-200 bg-white p-5"
          id={`step-${index + 1}`}
        >
          <div className="flex gap-3">
            <span
              aria-hidden="true"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground"
            >
              {index + 1}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-semibold text-brand-dark">{step.title}</h3>
              <p className="mt-2 whitespace-pre-line leading-relaxed text-gray-700">{step.text}</p>
              <figure className="mt-4">
                {/* Screenshots are owner-supplied PNGs; next/image needs known dimensions. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={step.image}
                  alt={step.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full rounded-lg border border-gray-200 bg-gray-50"
                />
                <figcaption className="mt-2 text-xs text-gray-500">
                  {imageCaption} {index + 1}
                </figcaption>
              </figure>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
