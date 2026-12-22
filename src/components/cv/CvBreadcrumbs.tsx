import Link from 'next/link';
import { cvBreadcrumbSchema, cvJsonLd, type CvBreadcrumbItem } from '@/lib/cv/schema';

export function CvBreadcrumbs({ items, label = 'Breadcrumb' }: { items: CvBreadcrumbItem[]; label?: string }) {
  return (
    <>
      <nav aria-label={label} className="text-sm text-gray-600">
        <ol className="flex flex-wrap items-center gap-1.5">
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            return (
              <li key={item.path} className="flex items-center gap-1.5">
                {index > 0 && (
                  <span aria-hidden="true" className="text-gray-400">
                    /
                  </span>
                )}
                {isLast ? (
                  <span aria-current="page" className="font-medium text-gray-900">
                    {item.name}
                  </span>
                ) : (
                  <Link href={item.path} className="hover:text-primary hover:underline">
                    {item.name}
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: cvJsonLd(cvBreadcrumbSchema(items)) }}
      />
    </>
  );
}
