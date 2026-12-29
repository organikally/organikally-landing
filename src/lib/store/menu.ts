// The categories as menus show them: staff's order and names, then any category that has
// products but no entry yet. Pure, so it runs under node:test.

import { departments } from '../site.ts';
import { categorySlug, type CategoryLike } from './categories.ts';
import type { Department } from './content.ts';

export type MenuDepartment = {
  key: string;
  slug: string;
  label: string;
  count?: number;
  /** Staff's picture for this category, when they gave one. */
  image: string | null;
  intro: string | null;
  hidden: boolean;
  /** A product whose pack picture stands for the category, for the ones we started with. */
  thumb: string | null;
};

/**
 * Every category with something to sell, in staff's order. When the server sent no categories
 * at all (it could not be reached), the whole list is kept so a menu is never empty.
 */
export function menuDepartments(set: Department[], live: CategoryLike[]): MenuDepartment[] {
  const row = (d: Department, c?: CategoryLike): MenuDepartment => ({
    key: d.name,
    slug: categorySlug(c ?? { key: d.name }),
    label: d.label,
    count: c?.count,
    image: d.image_url || null,
    intro: d.intro || null,
    hidden: Boolean(d.hidden),
    thumb: departments.find((x) => x.key === d.name)?.thumb ?? null,
  });
  const listed = set.flatMap((d) => {
    const c = live.find((x) => x.key === d.name);
    if (!c && live.length > 0) return [];
    return [row(d, c)];
  });
  const extra = live
    .filter((c) => !set.some((d) => d.name === c.key))
    .map((c) => row({ name: c.key, label: c.label }, c));
  return [...listed, ...extra];
}
