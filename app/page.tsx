import type { Metadata } from 'next';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import StoreProviders from '@/components/store/StoreProviders';
import DayStory from '@/components/home/DayStory';
import Shelf from '@/components/home/Shelf';
import Doorway from '@/components/home/Doorway';
import { rupees } from '@/components/home/money';
import JsonLd from '@/components/seo/JsonLd';
import { organizationSchema, websiteSchema } from '@/lib/schema';
import { getMembershipPlan, getProducts, getStoreConfig } from '@/lib/store/api';
import type { StorefrontProduct } from '@/lib/store/types';

// The homepage is one day in one kitchen: sunrise, morning, noon, evening and night on the
// same counter, then the shelf under it, then the door to the fields at the next dawn.
// Every part of the range gets its own moment; the shop at /store/ does the browsing.
// ISR (§2.3): tagged fetches revalidate on catalog publish.
export const revalidate = 300;

// Home inherits the root layout's default title/OG; it only needs its own
// self-canonical (every other route has one — REPORT §4.2).
export const metadata: Metadata = {
  alternates: { canonical: '/' },
  // Business profile ownership check for ChatGPT. Keep it: removing it can drop the verification.
  other: { 'business-profile-verification': 'Up6X30Dvq-M8pLgov_MOJfDGzUEvG20UXEYnjwe2hUk' },
};

export default async function Home() {
  const [config, plan, everything] = await Promise.all([
    getStoreConfig(),
    getMembershipPlan(),
    // The story still stands if the products cannot be read; it just shows no prices.
    getProducts({ page_size: 100 }).catch(() => null),
  ]);
  const products: Record<string, StorefrontProduct> = Object.fromEntries(
    (everything?.items ?? []).map((p) => [p.slug, p]),
  );
  const delivery = config
    ? `Free delivery over ${rupees(config.free_shipping_threshold_paise)}, flat ${rupees(config.flat_fee_paise)} below that.`
    : null;

  return (
    <StoreProviders>
      <JsonLd data={[organizationSchema(), websiteSchema()]} />
      <SiteHeader />
      <main id="main">
        <DayStory products={products} />
        <Shelf
          products={products}
          delivery={delivery}
          closed={config?.store_enabled === false}
          club={{
            discount: plan.active === false ? 0 : Math.round((plan.member_discount_bps ?? 0) / 100),
            pricePaise: plan.price_paise,
            freeDelivery: plan.free_delivery_for_members,
          }}
        />
        <Doorway />
      </main>
      <SiteFooter />
    </StoreProviders>
  );
}
