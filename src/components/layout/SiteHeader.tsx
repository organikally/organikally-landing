import { departments } from '@/lib/site';
import { rupees } from '@/components/market/money';
import { getCategories, getMembershipPlan, getStoreConfig } from '@/lib/store/api';
import { categoryHref, categorySlug } from '@/lib/store/categories';
import HeaderBar, { type Department } from './HeaderBar';

// The one header, on every page of the site and the shop. It reads the live categories so
// the Shop menu never offers an empty shelf.
export default async function SiteHeader() {
  const [live, config, plan] = await Promise.all([getCategories(), getStoreConfig(), getMembershipPlan()]);
  const clubOff = plan.active === false ? 0 : Math.round((plan.member_discount_bps ?? 0) / 100);
  const notes = [
    config && `Free delivery over ${rupees(config.free_shipping_threshold_paise)}`,
    config && `Flat ${rupees(config.flat_fee_paise)} delivery below that`,
    clubOff > 0 && `Club members pay ${clubOff}% less`,
    clubOff > 0 && plan.welcome_coins > 0 && `${plan.welcome_coins} coins when you join the Club`,
  ].filter((n): n is string => Boolean(n));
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
  return <HeaderBar departments={menu} categories={live} notes={notes} />;
}
