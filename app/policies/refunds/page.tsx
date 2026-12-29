import type { Metadata } from 'next';
import Link from 'next/link';
import PolicyPage from '@/components/policies/PolicyPage';
import { shortDays } from '@/lib/store/content';
import { getPolicyNumbers, getStoreContent } from '@/lib/store/api';
import { windowText } from '@/lib/store/policy-values';

// The return window is read from the store settings (refreshed every 5 minutes).
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Cancellation & Refund Policy',
  description:
    'How cancellations, returns and refunds work at Organikally — food-safety rules, timelines and the refund method.',
  alternates: { canonical: '/policies/refunds/' },
};

export default async function RefundPolicyPage() {
  const [{ returnWindowHours }, { delivery }] = await Promise.all([
    getPolicyNumbers(),
    getStoreContent(),
  ]);
  const windowLabel = windowText(returnWindowHours);
  return (
    <PolicyPage
      title="Cancellation & refund policy"
      updated="2026-12-23"
      intro="We sell food, so our return rules follow food-safety practice: fair to you, safe for every other kitchen we ship to."
      short={[
        { big: 'Any time', small: 'cancel yourself, until it ships' },
        { big: windowLabel, small: 'after delivery to ask for a return' },
        { big: 'Photos', small: 'of the food and its packing, sent from your order page' },
        { big: shortDays(delivery.refund), small: 'for the money to reach your bank' },
      ]}
      sections={[
        {
          heading: 'Cancelling an order',
          body: (
            <>
              <p>
                You can cancel an order yourself from your{' '}
                <Link
                  href="/store/orders/"
                  className="font-semibold text-forest underline underline-offset-4 hover:text-forest-deep"
                >
                  orders page
                </Link>
                , any time before it ships. If you have not paid, nothing is charged. If you have
                paid, we start a full refund straight away, and the order shows as cancelled once
                your bank confirms the refund.
              </p>
              <p>
                Orders that have already been dispatched can’t be cancelled mid-way, and free
                replacement orders can’t be cancelled. If you need help, open a support request from
                the order page.
              </p>
            </>
          ),
        },
        {
          heading: 'What can be returned',
          body: (
            <>
              <p>
                Because our products are food items, we accept returns or offer replacements only
                when something is genuinely wrong:
              </p>
              <ul className="list-disc space-y-1.5 pl-5">
                <li>The parcel or product arrived damaged or leaking</li>
                <li>You received the wrong item</li>
                <li>The product is past its printed best-before date on arrival</li>
                <li>A verifiable quality defect (e.g. spoilage on opening)</li>
              </ul>
              <p>
                Opened products can’t be returned for reasons of taste or preference — though if
                something isn’t right, tell us anyway; we’d rather know.
              </p>
            </>
          ),
        },
        {
          heading: 'How to ask for a return or replacement',
          body: (
            <>
              <p>
                Open the delivered order in your account and choose “Return or replace an item”.
                Pick the items, tell us what went wrong and add clear photos of the product and its
                packaging (up to 6). The request window is {windowLabel} from delivery; your order
                page shows exactly when it closes.
              </p>
              <p>
                We review every request. Updates show on your returns page, where you can follow it
                or withdraw it while it is still being reviewed. We also email each update to your
                address, once your email is verified; until then you see them on the site only.
              </p>
            </>
          ),
        },
        {
          heading: 'Refund method and timeline',
          body: (
            <>
              <p>
                Approved refunds go back to your original payment method through our payment partner
                (Razorpay). Once the refund is processed, banks typically credit the amount in 5–7
                business days. Your order page shows each refund as started and as processed.
              </p>
              <p>
                Where you’d prefer a replacement over a refund, we’ll ship one at no extra cost,
                subject to stock.
              </p>
            </>
          ),
        },
        {
          heading: 'Failed or duplicate payments',
          body: (
            <p>
              If a payment fails, your order stays saved and you can pay for it again from the order
              page. If money was debited but no order was created, the payment gateway auto-reverses
              it, usually within 5–7 business days. If it doesn’t, open a support request with the
              payment reference and we’ll chase it with Razorpay.
            </p>
          ),
        },
        {
          heading: 'Invoices and credit notes',
          body: (
            <p>
              When the GST invoice for your order is issued, it appears on the order page. Any
              refund after that comes with a credit note.
            </p>
          ),
        },
      ]}
    />
  );
}
