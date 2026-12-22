import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/** Related template links shown at the bottom of a template page. */
export function RelatedTemplates({
  heading,
  items,
}: {
  heading: string;
  items: { slug: string; name: string; description: string; href: string }[];
}) {
  if (items.length === 0) return null;
  return (
    <section className="mt-10">
      <h2 className="font-display text-xl font-bold">{heading}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <Link
            key={item.slug}
            href={item.href}
            className="group rounded-xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40"
          >
            <span className="flex items-center justify-between gap-2 font-semibold">
              {item.name}
              <ArrowRight className="h-4 w-4 shrink-0 opacity-50 transition-transform group-hover:translate-x-0.5" />
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">{item.description}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}