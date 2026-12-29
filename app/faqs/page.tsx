import type { Metadata } from 'next';
import Link from 'next/link';
import SeeAll from '@/components/market/SeeAll';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import JsonLd from '@/components/seo/JsonLd';
import FaqAccordion, { type FaqGroup } from './FaqAccordion';
import { LINK_IN_TEXT } from '@/components/read/Prose';
import { faqPageSchema } from '@/lib/schema';
import { getPolicyNumbers, getStoreContent } from '@/lib/store/api';
import { areaSentence, shippingSentence, windowText, type PolicyNumbers } from '@/lib/store/policy-values';

// Shipping fee, free-shipping line and return window come from the store settings, refreshed
// every 5 minutes, so the answers below never say something the checkout does not do.
export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Frequently asked questions',
  description:
    'Honest answers to the questions buyers actually ask about Organikally, from what cold-pressed mustard oil is to how ordering, delivery and Organikally Club work.',
  alternates: { canonical: '/faqs/' },
};

// FAQs. The product answers are the shared, claim-checked set from content/faqs.ts
// (reused verbatim). A second group answers store, delivery and membership questions,
// with real links to the pages that own each policy. The FAQPage JSON-LD combines
// both groups so the structured data matches exactly what is on the page.
const linkCls = LINK_IN_TEXT;

// Store/membership answers: plain-text `a` feeds the JSON-LD, `body` renders on the
// page with live links. Both say the same thing, honestly.
function buildStoreFaqs(policy: PolicyNumbers) {
  const area = areaSentence(policy.area);
  const shipping = shippingSentence(policy);
  const returnWindow = windowText(policy.returnWindowHours);
  return [
  {
    q: 'Where do you deliver, and how soon?',
    a: `${area ? `${area} ` : ''}We are still expanding the pincodes we serve, so enter yours at checkout or on a product page to see whether we currently deliver to you. ${shipping} The dispatch and delivery timeline for your address is set out in full in our shipping policy.`,
    body: (
      <>
        {area ? `${area} ` : ''}We are still expanding the pincodes we serve, so enter yours at checkout or on a{' '}
        <Link href="/store/" className={linkCls}>
          product page
        </Link>{' '}
        to see whether we currently deliver to you. {shipping} The dispatch and delivery
        timeline for your address is set out in full in our{' '}
        <Link href="/policies/shipping/" className={linkCls}>
          shipping policy
        </Link>
        .
      </>
    ),
  },
  {
    q: 'What is your return and refund policy?',
    a: `Because we sell food, we accept returns or replacements only when something is genuinely wrong, such as a damaged, leaking or incorrect item. Ask within ${returnWindow} of delivery, from the delivered order in your account, with photos. Replies about a return or support request are emailed to a verified email address; until your email is verified they show on the site only. Our cancellation and refund policy explains exactly what we do and how fast.`,
    body: (
      <>
        Because we sell food, we accept returns or replacements only when something is genuinely
        wrong, such as a damaged, leaking or incorrect item. Ask within {returnWindow} of delivery,
        from the delivered order in your account, with photos. Replies about a return or support
        request are emailed to a verified email address; until your email is verified they show
        on the site only. Our{' '}
        <Link href="/policies/refunds/" className={linkCls}>
          cancellation and refund policy
        </Link>{' '}
        explains exactly what we do and how fast.
      </>
    ),
  },
  {
    q: 'What is Organikally Club?',
    a: 'Organikally Club is our annual membership. Members get free delivery on every order, everyday member savings, and Organikally Coins that earn faster and redeem at full value. The current price and benefits are on the membership page.',
    body: (
      <>
        Organikally Club is our annual membership. Members get free delivery on every order,
        everyday member savings, and Organikally Coins that earn faster and redeem at full value.
        The current price and benefits are on the{' '}
        <Link href="/store/membership/" className={linkCls}>
          membership page
        </Link>
        .
      </>
    ),
  },
  {
    q: 'How do I track my order?',
    a: 'Sign in and open your orders to see the current status of anything you have placed. If you cannot find an update, or something looks stuck, contact us with your order number and we will chase it for you.',
    body: (
      <>
        Sign in and open{' '}
        <Link href="/store/orders/" className={linkCls}>
          your orders
        </Link>{' '}
        to see the current status of anything you have placed. If you cannot find an update, or
        something looks stuck,{' '}
        <Link href="/contact/" className={linkCls}>
          contact us
        </Link>{' '}
        with your order number and we will chase it for you.
      </>
    ),
  },
  ];
}

const kindOf = (q: string): 'orders' | 'cooking' | 'body' | 'oil' =>
  /order|deliver|buy|wholesale|price/i.test(q)
    ? 'orders'
    : /cook|dish|achaar|pickl|store it|smoke point/i.test(q)
      ? 'cooking'
      : /cholesterol|omega|massage|banned/i.test(q)
        ? 'body'
        : 'oil';

export default async function FaqsPage() {
  const [numbers, content] = await Promise.all([getPolicyNumbers(), getStoreContent()]);
  const storeFaqs = buildStoreFaqs(numbers);
  const { faqs } = content;
  // The oil questions, sorted by what the reader is doing. One nobody has sorted yet is about the oil.
  const oil = faqs.map((f) => ({ q: f.q, a: f.a, text: f.a, kind: kindOf(f.q) }));
  const groups: FaqGroup[] = [
    {
      id: 'orders',
      title: 'Orders and the Club',
      items: [
        ...storeFaqs.map((f) => ({ q: f.q, a: f.body, text: f.a })),
        ...oil.filter((f) => f.kind === 'orders'),
      ],
    },
    { id: 'cooking', title: 'Cooking and keeping', items: oil.filter((f) => f.kind === 'cooking') },
    { id: 'oil', title: 'About our oil and food', items: oil.filter((f) => f.kind === 'oil') },
    { id: 'body', title: 'Food facts', items: oil.filter((f) => f.kind === 'body') },
  ].filter((g) => g.items.length > 0);

  // FAQPage structured data: reuse the shared faqSchema() for the product set, then
  // extend its mainEntity with the store answers so the schema mirrors the full page.
  const productFaqSchema = faqPageSchema(faqs);
  const pageSchema = {
    ...productFaqSchema,
    mainEntity: [
      ...productFaqSchema.mainEntity,
      ...storeFaqs.map((f) => ({
        '@type': 'Question',
        name: f.q,
        acceptedAnswer: { '@type': 'Answer', text: f.a },
      })),
    ],
  };

  return (
    <StoryShell>
      <JsonLd data={pageSchema} />
      <StoryTitle title="Poochhiye">
        What people ask us about orders, the oil and cooking with it.
      </StoryTitle>
      <FaqAccordion groups={groups} />
      <section className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-[32px] bg-market-haldi p-6 md:p-12 lg:mt-24 lg:rounded-[40px]">
        <div>
          <h2 className="text-head">Not here?</h2>
          <p className="mt-3 text-copy text-ink md:text-lead">Write in. A real person reads every message.</p>
        </div>
        <SeeAll href="/contact/" label="Contact us" />
      </section>
    </StoryShell>
  );
}
