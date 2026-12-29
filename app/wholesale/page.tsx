import type { Metadata } from 'next';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell from '@/components/story/StoryShell';
import { storeBreadcrumbSchema } from '@/lib/schema';
import PriceSlip from './PriceSlip';
import { getStoreContent } from '@/lib/store/api';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Wholesale Club',
  description:
    'Bulk and trade supply of Organikally cold-pressed mustard oil and organic staples for kirana stores, cloud kitchens, restaurants and corporate gifting.',
  alternates: { canonical: '/wholesale/' },
};

// Honest by design: no invented tiers and no printed prices. Bulk prices are quoted for each
// buyer, so the page helps them ask well and says so.
const TERMS = [
  { name: 'Price', text: 'Worked out for the amount you take, never a fixed rate card.' },
  { name: 'Papers', text: 'Our FSSAI details for your records, when you ask.' },
  { name: 'Supply', text: 'Planned with you, so you are not guessing between deliveries.' },
  { name: 'Person', text: 'One person who knows your account, not a new inbox every time.' },
];

export default async function WholesalePage() {
  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Wholesale', path: '/wholesale/' },
        ])}
      />
      <header className="relative overflow-hidden rounded-[32px] bg-[#BFD6A6] lg:rounded-[40px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/pages/godown.webp"
          srcSet="/media/pages/godown-800.webp 800w, /media/pages/godown.webp 1536w"
          sizes="(min-width: 768px) 1120px, 170vw"
          alt="A grain store with jute sacks, cartons, oil tins, a platform scale and a handcart"
          width={1536}
          height={1024}
          fetchPriority="high"
          className="aspect-[4/3] w-full object-cover object-right md:aspect-[2/1] md:object-[50%_60%]"
        />
        <div className="p-6 pb-8 md:absolute md:inset-y-0 md:left-0 md:flex md:w-[42%] md:flex-col md:justify-center md:p-10 lg:p-14">
          <h1 className="text-head">Bori bhar ke?</h1>
          <p className="mt-4 text-pretty text-copy text-ink lg:text-lead">
            Oil, dal, atta, gur and khand in bulk, for shops, kitchens and gifting.
          </p>
          <a
            href="#slip"
            className="mt-6 inline-flex h-14 w-fit items-center rounded-full bg-forest px-8 text-copy font-semibold text-paper transition hover:bg-forest-deep active:scale-[0.98]"
          >
            Ask for a price
          </a>
        </div>
      </header>

      <PriceSlip whatsappNumber={(await getStoreContent()).links.whatsapp_number} />

      <section aria-labelledby="terms" className="mt-16 lg:mt-24">
        <h2 id="terms" className="text-head">
          What you can count on
        </h2>
        <dl className="mt-8 grid gap-x-12 gap-y-6 md:grid-cols-2">
          {TERMS.map((t) => (
            <div key={t.name} className="flex items-baseline gap-6">
              <dt className="w-20 shrink-0 font-display text-title text-forest">{t.name}</dt>
              <dd className="text-pretty text-copy text-ink md:text-lead">{t.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </StoryShell>
  );
}
