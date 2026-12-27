import { lookOf } from '@/components/market/data';
import { departments } from '@/lib/site';
import { categoryHref, categorySlug } from '@/lib/store/categories';
import type { StoreCategory } from '@/lib/store/types';

/**
 * The live departments in our own order, with their names, drawings and colours. A category
 * added in the admin that we have no name for still shows, at the end, under its own name.
 */
export function shopDepartments(live: StoreCategory[]) {
  const known = departments.flatMap((d) => live.find((c) => c.key === d.key) ?? []);
  return [...known, ...live.filter((c) => !known.includes(c))].map((c) => {
    const slug = categorySlug(c);
    return {
      key: c.key,
      id: slug,
      label: departments.find((d) => d.key === c.key)?.label ?? c.label,
      count: c.count,
      href: categoryHref(slug),
      ...lookOf(c.key),
    };
  });
}
