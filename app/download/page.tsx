import type { Metadata } from 'next';
import Link from 'next/link';
import { Mail } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell from '@/components/story/StoryShell';
import { BTN_PRIMARY } from '@/components/store/ui/styles';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Download the app',
  description:
    'Browse the Organikally pantry, track orders, earn Organikally Coins and join Organikally Club from your phone. Launching soon on iOS and Android.',
  alternates: { canonical: '/download/' },
};

// The app is not in the stores yet, so there are no store buttons and no made-up screens: the
// phone shows only our name, and the one thing to do is ask for a note on the day it opens.
const DOES = [
  { name: 'Order again', text: 'Last month’s atta, dal and oil, back in the cart in one tap.' },
  { name: 'Follow the parcel', text: 'From packed to your door, without writing to us.' },
  { name: 'Keep your coins', text: 'Earn them on orders and spend them at checkout.' },
  { name: 'Carry the Club', text: 'Your member prices and end date, always with you.' },
];

const mail = `mailto:${site.email}?subject=${encodeURIComponent('Notify me when the Organikally app launches')}`;

export default function DownloadPage() {
  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'The app', path: '/download/' },
        ])}
      />
      <div className="grid items-center gap-10 lg:grid-cols-[5fr_6fr] lg:gap-20">
        <div className="relative overflow-hidden rounded-[32px] lg:rounded-[40px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/pages/phone.webp"
            alt="A hand holding a phone in a kitchen"
            width={1024}
            height={1536}
            fetchPriority="high"
            className="w-full"
          />
          <div className="absolute left-[26.8%] top-[11.6%] flex h-[65.4%] w-[46.6%] flex-col items-center justify-center gap-4 px-4 text-center text-paper">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/organikally-wordmark-light.webp" alt="Organikally" width={805} height={200} className="w-[86%]" />
            <span className="text-note md:text-copy">Coming soon</span>
          </div>
        </div>
        <div>
          <h1 className="text-head">Rasoi, in your pocket</h1>
          <p className="mt-6 text-pretty text-lead text-ink">
            Our app is on its way to iPhone and Android. Ask for a note and we will write to you on
            the day it opens, and not before.
          </p>
          <a href={mail} className={`${BTN_PRIMARY} mt-6`}>
            <Mail className="h-5 w-5" aria-hidden="true" />
            Tell me when it opens
          </a>
          <dl className="mt-12 space-y-6">
            {DOES.map((d) => (
              <div key={d.name}>
                <dt className="font-display text-title text-forest">{d.name}</dt>
                <dd className="mt-1 text-pretty text-copy text-ink">{d.text}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 text-copy text-ink">
            Until then, this site works well on a phone.{' '}
            <Link href="/store/" className="font-semibold text-forest underline underline-offset-4">
              Open the shop
            </Link>
          </p>
        </div>
      </div>
    </StoryShell>
  );
}
