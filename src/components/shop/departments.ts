import { lookOf, ours } from '@/components/market/data';
import { categoryHref } from '@/lib/store/categories';
import type { Department } from '@/lib/store/content';
import { menuDepartments } from '@/lib/store/menu';
import type { StoreCategory } from '@/lib/store/types';

/**
 * The live departments in staff's order, with their names, pictures and colours. A category
 * with no entry yet still shows, at the end, under its own name. Hidden ones are left out of
 * the menus, but their own page and shelf stay.
 */
export function shopDepartments(set: Department[], live: StoreCategory[]) {
  return menuDepartments(set, live).map((d) => {
    const look = lookOf(d.key);
    return {
      key: d.key,
      id: d.slug,
      label: d.label,
      count: d.count,
      intro: d.intro,
      hidden: d.hidden,
      href: categoryHref(d.slug),
      art: d.image ? ours(d.image) : look.art,
      panel: look.panel,
    };
  });
}
