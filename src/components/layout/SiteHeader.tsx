import { rupees } from '@/components/market/money';
import { lookOf, ours } from '@/components/market/data';
import {
  getCategories,
  getMembershipPlan,
  getStoreConfig,
  getStoreContent,
} from '@/lib/store/api';
import { categoryHref } from '@/lib/store/categories';
import { menuDepartments } from '@/lib/store/menu';
import { mainShot } from '@/lib/store/packs';
import HeaderBar, { type Department, type Note } from './HeaderBar';

// The one header, on every page of the site and the shop. It reads the live categories so
// the Shop menu never offers an empty shelf.
export default async function SiteHeader() {
  const [live, config, plan, content] = await Promise.all([
    getCategories(),
    getStoreConfig(),
    getMembershipPlan(),
    getStoreContent(),
  ]);
  const clubOff = plan.active === false ? 0 : Math.round((plan.member_discount_bps ?? 0) / 100);
  const facts = [
    config && `Free delivery over ${rupees(config.free_shipping_threshold_paise)}`,
    config && `Flat ${rupees(config.flat_fee_paise)} delivery below that`,
    clubOff > 0 && `Club members pay ${clubOff}% less`,
    clubOff > 0 && plan.welcome_coins > 0 && `${plan.welcome_coins} coins when you join the Club`,
  ].filter((n): n is string => Boolean(n));
  const notes: Note[] = [...content.announcements, ...facts.map((text) => ({ text, href: null }))];
  const menu: Department[] = menuDepartments(content.departments, live)
    .filter((d) => !d.hidden)
    .map((d) => ({
      label: d.label,
      href: categoryHref(d.slug),
      thumb: d.image
        ? ours(d.image)
        : d.thumb
          ? mainShot(d.thumb)
          : lookOf(d.key).art,
      count: d.count,
    }));
  const closed =
    config?.store_enabled === false
      ? (content.closed_message ??
        'We are not taking orders just now. You can keep browsing; please check back shortly.')
      : null;
  return (
    <>
      <HeaderBar departments={menu} categories={live} notes={notes} />
      {closed && (
        <p role="status" className="bg-market-wheat px-6 py-3 text-center text-copy text-ink">
          {closed}
        </p>
      )}
    </>
  );
}
