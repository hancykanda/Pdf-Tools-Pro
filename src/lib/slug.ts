/** URL-safe slug from real database values (level / subject / title). */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/** Reverse-map a slug against real values from the database. */
export function fromSlug<T extends string>(slug: string, values: readonly T[]): T | null {
  return values.find((v) => slugify(v) === slug) ?? null;
}

/** Year + title-based paper slug, e.g. 2024-biology-form-4-paper-2. */
export function paperSlug(year: number, title: string): string {
  return `${year}-${slugify(title)}`.slice(0, 120);
}
