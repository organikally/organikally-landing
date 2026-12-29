import type { Metadata } from 'next';
import Link from 'next/link';
import PolicyPage from '@/components/policies/PolicyPage';
import { getLegal, getPolicyNumbers } from '@/lib/store/api';
import { entityLine, supportEmail } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What data organikaly.com collects, why, and the choices you have.',
  alternates: { canonical: '/policies/privacy/' },
};

export default async function PrivacyPage() {
  const [legal, policy] = await Promise.all([getLegal(), getPolicyNumbers()]);
  const days = policy.privacyResponseDays;
  const entity = entityLine(legal);
  const email = supportEmail(legal);
  return (
    <PolicyPage
      title="Privacy policy"
      updated="2026-12-29"
      intro="We collect the minimum needed to run a store: your account, your orders, and how the site is used. We don’t sell personal data."
      short={[
        { big: 'Never sold', small: 'couriers and the payment company get only what they need' },
        { big: 'Yours', small: 'download or erase your details from your account' },
        { big: `${days} days`, small: 'at most, to answer any request about your data' },
        { big: 'No card', small: 'numbers are ever kept on our servers' },
      ]}
      sections={[
        {
          heading: 'What we collect',
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Account details</strong> — name, email, phone (if
                given), delivery addresses and your password stored as a salted hash.
              </li>
              <li>
                <strong className="text-ink">Order details</strong> — what you bought, amounts,
                delivery address, order status and courier tracking.
              </li>
              <li>
                <strong className="text-ink">Payment</strong> — processed entirely by Razorpay; we
                receive a payment reference and status, never your card or banking credentials.
              </li>
              <li>
                <strong className="text-ink">On-device data</strong> — your guest cart and sign-in
                token live in your browser’s local storage so the store works; they aren’t
                tracking identifiers.
              </li>
              <li>
                <strong className="text-ink">Reviews and messages</strong> — reviews you submit,
                delivery ratings, and the requests and replies you send us through support.
              </li>
              <li>
                <strong className="text-ink">Return photos</strong> — photos you upload to ask for
                a return or replacement. They are stored privately and shown only to you and our
                team.
              </li>
              <li>
                <strong className="text-ink">Notification choices</strong> — which app, SMS or
                WhatsApp updates you switched on. WhatsApp updates are off until you opt in.
              </li>
            </ul>
          ),
        },
        {
          heading: 'What we use it for',
          body: (
            <p>
              Fulfilling and supporting your orders (including payment, delivery updates, returns,
              refunds and GST invoices), account access, fraud prevention and legally required records
              (tax, consumer protection). We send offers and news by email only if you asked for them, and we don’t sell or rent personal data to anyone.
            </p>
          ),
        },
        {
          heading: 'Cookies and measuring visits',
          body: (
            <>
              <p>
                When we have switched on visit counting, a bar at the bottom of the page asks first.
                Only if you press Accept do we load Google Analytics, and Meta’s pixel if we use
                it, to count visits and see which adverts bring people here. Until then neither is
                loaded and nothing is sent to them. If you press “No thanks”, nothing is loaded.
              </p>
              <p>
                We send them the pages you view, what you add to your cart and the order total and
                items when you buy. We never send your name, email, phone, address or what you
                search for, and web addresses are sent without anything after the “?”, apart from
                campaign tags.
              </p>
              <p>
                Your choice is kept in this browser. To change it, press “Cookie choices” at the
                bottom of any page.
              </p>
            </>
          ),
        },
        {
          heading: 'Email about offers and news',
          body: (
            <p>
              We send these only if you ticked the box when you signed up or switched them on in your
              account’s Notification settings. Every one has an unsubscribe link that works without
              signing in. Emails about your orders are part of the service and are always sent.
            </p>
          ),
        },
        {
          heading: 'Who we share it with',
          body: (
            <p>
              Only the services needed to run the store: our payment gateway (Razorpay), courier
              partners (name and address on the shipping label), our hosting/infrastructure
              providers, and, only if you accept cookies, Google and Meta for counting visits. Each receives only what it needs.
            </p>
          ),
        },
        {
          heading: 'How long we keep it',
          body: (
            <>
              <p>
                <strong className="text-ink">Orders and GST invoices</strong> (and credit notes) are
                kept as long as tax law requires, with the name and address printed on them. They
                are not erased when you close your account.
              </p>
              <p>
                <strong className="text-ink">Account details</strong> are kept while your account is
                open. When you close it, we erase your profile, saved addresses, cart, phone-app
                devices, notification settings and the text of your support messages and return
                notes. Your reviews stay, shown under “Former customer”. Return photos are kept
                with the return. Records of staff actions are kept for security.
              </p>
            </>
          ),
        },
        {
          heading: 'Your choices',
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                <strong className="text-ink">Correct your details</strong> — change your name, phone,
                email, password and saved addresses on your{' '}
                <Link href="/store/account/" className="font-semibold text-forest underline underline-offset-4 hover:text-forest-deep">
                  account page
                </Link>
                .
              </li>
              <li>
                <strong className="text-ink">Get a copy of your data</strong> — download it from your
                account page.
              </li>
              <li>
                <strong className="text-ink">Close your account</strong> — ask on your account page.
                Sign-in is switched off at once and we erase your personal details, as described
                above. It cannot be done while a paid order is still on its way, an order is waiting
                for payment, or a refund or return is open.
              </li>
              <li>
                <strong className="text-ink">Cannot sign in?</strong> Use the{' '}
                <Link
                  href="/store/privacy-request/"
                  className="font-semibold text-forest underline underline-offset-4 hover:text-forest-deep"
                >
                  privacy request form
                </Link>
                . We check that the request really comes from you before we send or erase anything.
              </li>
              <li>We answer every request within {days} days.</li>
              <li>
                <strong className="text-ink">Email replies</strong> — replies about returns and
                support are emailed only to a verified email address. Until yours is verified, they
                show on the site only.
              </li>
              <li>Choose which app, SMS and WhatsApp updates you get in your account’s Notification settings.</li>
              <li>You can browse and fill a cart without an account; sign-in is needed only to pay.</li>
            </ul>
          ),
        },
        {
          heading: 'Security',
          body: (
            <p>
              All traffic is encrypted in transit (HTTPS). Passwords are hashed, access to
              production systems is restricted, and staff actions on orders are audit-logged.
            </p>
          ),
        },
        {
          heading: 'Contact',
          body: (
            <p>
              Data questions and requests: {email}. Data fiduciary details:{' '}
              {entity ?? 'Organikally. Our registered name and address are being added'}.
            </p>
          ),
        },
      ]}
    />
  );
}
