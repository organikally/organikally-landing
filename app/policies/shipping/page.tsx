import type { Metadata } from 'next';
import Link from 'next/link';
import PolicyPage from '@/components/policies/PolicyPage';
import { shortDays } from '@/lib/store/content';
import { getPolicyNumbers, getStoreContent } from '@/lib/store/api';
import { areaSentence, rupees, shippingSentence } from '@/lib/store/policy-values';

// The fee and the free-shipping line are read from the store settings (refreshed every 5
// minutes), so this page never says something the checkout does not do.
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Shipping Policy',
  description:
    'How Organikally ships: charges, timelines, serviceable areas and what to do if a delivery goes wrong.',
  alternates: { canonical: '/policies/shipping/' },
};

export default async function ShippingPolicyPage() {
  const [policy, { delivery }] = await Promise.all([getPolicyNumbers(), getStoreContent()]);
  const area = areaSentence(policy.area);
  return (
    <PolicyPage
      title="Shipping policy"
      updated="2026-12-23"
      intro="Everything we ship is packed to order from our fulfilment centre and sent by tracked courier."
      short={[
        { big: rupees(policy.flatFeePaise), small: 'delivery on every order' },
        ...(policy.flatFeePaise > 0 && policy.freeShippingThresholdPaise > 0
          ? [{ big: `${rupees(policy.freeShippingThresholdPaise)}+`, small: 'and delivery is free' }]
          : []),
        { big: shortDays(delivery.dispatch), small: 'to pack and hand over, on working days' },
        { big: shortDays(delivery.transit), small: 'with the courier, on working days' },
      ]}
      sections={[
        {
          heading: 'Shipping charges',
          body: (
            <>
              <p>
                {shippingSentence(policy)} The exact charge for your order is always shown at
                checkout before you pay — there are no surprises after payment.
              </p>
            </>
          ),
        },
        {
          heading: 'Where we deliver',
          body: (
            <>
              {area && <p>{area}</p>}
              <p>
                Serviceable pincodes are checked at checkout. If we can’t deliver to your pincode
                yet, checkout will tell you before any payment is taken.
              </p>
            </>
          ),
        },
        {
          heading: 'Dispatch and delivery timelines',
          body: (
            <>
              <p>
                Orders are typically packed and dispatched within {delivery.dispatch} of payment
                confirmation. Courier delivery usually takes {delivery.transit} depending on your
                location; remote pincodes can take longer.
              </p>
              <p>
                You’ll receive the courier name, AWB number and a tracking link on your order page
                once your parcel ships, along with the courier’s latest updates as they come in.
                You can also open the tracking link from your shipping email without signing in.
              </p>
            </>
          ),
        },
        {
          heading: 'Damaged, missing or delayed parcels',
          body: (
            <>
              <p>
                If your parcel arrives damaged, items are missing, or tracking has been stuck for
                more than 7 days, send us a request from your{' '}
                <Link href="/store/support/" className="font-semibold text-forest underline underline-offset-4 hover:text-forest-deep">
                  support page
                </Link>{' '}
                (or use “Return or replace an item” on the order, with photos, for damage). We’ll investigate with the courier and make it right with a
                replacement or refund as per our{' '}
                <a href="/policies/refunds/" className="font-semibold text-forest underline underline-offset-4 hover:text-forest-deep">
                  refund policy
                </a>
                .
              </p>
            </>
          ),
        },
        {
          heading: 'Order changes after dispatch',
          body: (
            <p>
              We can’t reroute a parcel once it’s with the courier. If you need to change a
              delivery address, contact us before your order ships.
            </p>
          ),
        },
      ]}
    />
  );
}
