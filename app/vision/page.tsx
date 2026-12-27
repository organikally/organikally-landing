import type { Metadata } from 'next';
import Link from 'next/link';
import { Sparkles, Ban, Eye, HandHeart, MessageCircle, Hash } from 'lucide-react';
import MarketingShell, { Section, PageHero } from '@/components/marketing/MarketingShell';
import SectionTitle from '@/components/ui/SectionTitle';
import Reveal from '@/components/ui/Reveal';

export const metadata: Metadata = {
  title: 'Our Vision & Mission',
  description:
    'What Organikally is working towards: everyday staples that are cold-pressed, stone-ground and unpolished, and a shop that says only what it can prove.',
  alternates: { canonical: '/vision/' },
};

// The principles we hold to. Each is a plain rule, not a slogan, and stays inside
// approved claim territory (process, source, freshness, honesty).
const principles = [
  {
    icon: Sparkles,
    title: 'Honesty over hype',
    body: 'We describe the food as it is, and skip the claims we cannot prove.',
  },
  {
    icon: Ban,
    title: 'Nothing refined out',
    body: 'Oil is pressed, atta is stone-ground and gur is boiled. Colour and aroma stay in.',
  },
  {
    icon: Eye,
    title: 'Freshness you can see',
    body: 'The packing date is printed on the pack, next to the use-by date.',
  },
  {
    icon: HandHeart,
    title: 'Fair to the farm',
    body: 'We want you to see the names and faces of the people who grow your food, once they say yes.',
  },
  {
    icon: MessageCircle,
    title: 'Open to correction',
    body: 'If a line on this site or on a pack is wrong, tell us and we will fix it.',
  },
  {
    icon: Hash,
    title: 'A number on every pack',
    body: 'Each pack carries a batch number. Send it to us if anything seems wrong.',
  },
];

export default function VisionPage() {
  return (
    <MarketingShell>
      <Section className="pb-14 md:pb-20">
        <PageHero
          eyebrow="Where we’re headed"
          title="Our vision & mission"
          lead="Two plain statements about the food we want on India’s shelves, and the way we intend to get it there."
        />
      </Section>

      {/* Vision & Mission statement blocks */}
      <Section className="pb-16 md:pb-24">
        <div className="grid gap-6 md:grid-cols-2 md:gap-8">
          <Reveal direction="left">
            <article className="flex h-full flex-col rounded-card border border-line bg-surface p-8 md:p-10">
              <p className="eyebrow">Our vision</p>
              <p className="mt-5 font-display text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.18] text-ink">
                An India where everyday staples are unrefined and trusted, where the oil, the dal
                and the sugar in a kitchen are the real thing.
              </p>
            </article>
          </Reveal>
          <Reveal direction="right">
            <article className="flex h-full flex-col rounded-card border border-line bg-surface p-8 md:p-10">
              <p className="eyebrow">Our mission</p>
              <p className="mt-5 font-display text-[clamp(1.5rem,2.4vw,2.1rem)] leading-[1.18] text-ink">
                To bring cold-pressed, stone-ground and unpolished food to every kitchen, and to say
                only what we can prove.
              </p>
            </article>
          </Reveal>
        </div>
      </Section>

      {/* Principles */}
      <Section tone="surface" className="py-16 md:py-24">
        <SectionTitle eyebrow="How we work">The principles that guide us</SectionTitle>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {principles.map((p, i) => {
            const Icon = p.icon;
            return (
              <Reveal key={p.title} delay={(i % 3) * 60}>
                <article className="h-full rounded-card border border-line bg-paper p-6">
                  <span className="flex h-11 w-11 items-center justify-center rounded-chip bg-forest/10">
                    <Icon className="h-6 w-6 text-forest" strokeWidth={1.7} aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 font-display text-lg text-ink">{p.title}</h3>
                  <p className="mt-2 leading-relaxed text-ink-muted">{p.body}</p>
                </article>
              </Reveal>
            );
          })}
        </div>
      </Section>

      {/* Pull-quote band */}
      <Section className="py-16 md:py-24">
        <Reveal>
          <figure className="relative overflow-hidden rounded-card bg-forest-deep px-6 py-14 text-center shadow-panel md:px-16 md:py-20">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full"
              style={{
                background:
                  'radial-gradient(closest-side, rgb(var(--yellow) / 0.18), rgb(var(--yellow) / 0) 70%)',
              }}
            />
            <blockquote className="relative mx-auto max-w-3xl font-display text-[clamp(1.6rem,3.4vw,2.6rem)] leading-[1.2] text-cream">
              We would rather leave a claim out than print one we cannot prove.
            </blockquote>
            <figcaption className="relative mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-yellow">
              The Organikally promise
            </figcaption>
          </figure>
        </Reveal>
      </Section>

      {/* CTA */}
      <Section width="measure" className="pb-20 md:pb-28">
        <Reveal className="text-center">
          <h2 className="font-display text-2xl text-ink">See where it comes from</h2>
          <p className="mt-3 text-ink-muted">
            See what grows in each month of the year, or read our story.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/farmers/"
              className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-3 font-medium text-cream transition-colors duration-300 hover:bg-forest-deep"
            >
              The farmer’s year
            </Link>
            <Link
              href="/about/"
              className="inline-flex items-center gap-2 rounded-full border border-ink/20 bg-paper px-6 py-3 font-medium text-ink transition-colors duration-300 hover:bg-surface"
            >
              About us
            </Link>
          </div>
        </Reveal>
      </Section>
    </MarketingShell>
  );
}
