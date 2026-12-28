import type { Metadata } from 'next';
import { Mail } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell from '@/components/story/StoryShell';
import { BTN_PRIMARY } from '@/components/store/ui/styles';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Careers',
  description:
    'Help build a cleaner, more honest pantry for India. There are no open roles right now, but we are always glad to hear from good people.',
  alternates: { canonical: '/careers/' },
};

// No invented listings: there is nothing open, and the page says so first.
const WORK = [
  'Oil, dal and khand that people actually cook with.',
  'A small team, so you own a whole problem, not a slice of one.',
  'Work that runs from the grower to the kitchen, not only on a screen.',
];

const STEPS = [
  { name: 'Write in', text: 'A short note about you and what you would want to build. No long forms.' },
  { name: 'Talk', text: 'An honest conversation, both ways, to see if it fits.' },
  { name: 'Try it', text: 'Something close to the real work, so both sides know before anyone commits.' },
];

const mail = `mailto:${site.email}?subject=${encodeURIComponent('Working with Organikally')}`;

export default function CareersPage() {
  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Careers', path: '/careers/' },
        ])}
      />
      <div className="grid items-center gap-8 lg:grid-cols-[6fr_6fr] lg:gap-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/pages/packing-table.webp"
          alt="Two people packing toor dal and tying a carton with jute string"
          width={1200}
          height={800}
          fetchPriority="high"
          className="aspect-[4/3] w-full rounded-[32px] object-cover lg:order-last lg:aspect-[5/4] lg:rounded-[40px]"
        />
        <div>
          <h1 className="text-head">Haath bataoge?</h1>
          <p className="mt-6 text-pretty text-lead text-ink">
            No open roles right now. We still like hearing from good people, and we keep every note on
            file.
          </p>
          <a href={mail} className={`${BTN_PRIMARY} mt-6`}>
            <Mail className="h-5 w-5" aria-hidden="true" />
            Introduce yourself
          </a>
          <h2 className="mt-12 text-title">What the work is like</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-copy text-ink marker:text-forest">
            {WORK.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      </div>

      <section aria-labelledby="hire" className="mt-16 rounded-[32px] bg-market-wheat p-6 md:p-12 lg:mt-24 lg:rounded-[40px]">
        <h2 id="hire" className="text-head">
          How we hire
        </h2>
        <ol className="mt-8 grid gap-8 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.name}>
              <h3 className="text-title text-forest">{s.name}</h3>
              <p className="mt-2 text-pretty text-copy text-ink">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </StoryShell>
  );
}
