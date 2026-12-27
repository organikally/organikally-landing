import { departments } from '@/lib/site';
import { getCategories } from '@/lib/store/api';
import { categoryHref, categorySlug } from '@/lib/store/categories';
import HeaderBar, { type Department } from './HeaderBar';

// The one header, on every page of the site and the shop. It reads the live categories so
// the Shop menu never offers an empty shelf.
export default async function SiteHeader() {
  const live = await getCategories();
  const menu: Department[] = departments.flatMap((d) => {
    const row = live.find((c) => c.key === d.key);
    // Nothing came back at all (server unreachable): still show the full menu.
    if (!row && live.length > 0) return [];
    return [
      {
        label: d.label,
        href: categoryHref(row ? categorySlug(row) : d.key),
        thumb: `/media/products/${d.thumb}/pack.webp`,
        count: row?.count,
      },
    ];
  });
  return <HeaderBar departments={menu} categories={live} />;
}
