import type { Metadata } from 'next';
import JsonLd from '@/components/seo/JsonLd';
import NextStory from '@/components/story/NextStory';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import { storeBreadcrumbSchema } from '@/lib/schema';

export const metadata: Metadata = {
  title: 'Our Vision & Mission',
  description:
    'What Organikally is working towards: everyday staples that are cold-pressed, stone-ground and unpolished, and a shop that says only what it can prove.',
  alternates: { canonical: '/vision/' },
};

// Plain rules, not slogans. Each one stays inside what we can show.
const RULES = [
  { rule: 'Say only what we can prove', how: 'We would rather leave a claim out than print one we cannot prove.' },
  { rule: 'Refine nothing out', how: 'Oil is pressed, atta is stone-ground and gur is boiled. Colour and aroma stay in.' },
  { rule: 'Print the packing date', how: 'It is on the pack, next to the use-by date.' },
  { rule: 'Number every pack', how: 'Each pack carries a batch number. Send it to us if anything seems wrong.' },
  { rule: 'Show who grew it', how: 'We want you to see the names and faces of the people who grow your food, once they say yes.' },
  { rule: 'Fix our mistakes', how: 'If a line on this site or on a pack is wrong, tell us and we will correct it.' },
];

const statement =
  'text-balance font-display text-[clamp(1.5rem,1.1rem+1.5vw,2.25rem)] leading-[1.25]';

export default function VisionPage() {
  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Vision and mission', path: '/vision/' },
        ])}
      />
      <StoryTitle title="Thali mein sab asli">
        Real food on every plate. That is where we want to go, and these are the rules we keep on the
        way.
      </StoryTitle>

      {/* Picture and words change sides, like a woven border. */}
      <div className="grid overflow-hidden rounded-[32px] md:grid-cols-2 lg:rounded-[40px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/pages/family.webp"
          alt="A family lunch from above: thalis of dal, rice, roti and gur, with many hands reaching in"
          width={1200}
          height={800}
          fetchPriority="high"
          className="aspect-[4/3] h-full w-full object-cover"
        />
        <div className="flex flex-col justify-center bg-forest p-6 py-10 md:p-10 lg:p-12">
          <h2 className="font-sans text-copy font-semibold !text-market-haldi">Our vision</h2>
          <p className={`mt-3 text-paper ${statement}`}>
            An India where everyday staples are unrefined and trusted, where the oil, the dal and the
            sugar in a kitchen are the real thing.
          </p>
        </div>
        <div className="flex flex-col justify-center bg-market-haldi p-6 py-10 md:p-10 lg:p-12">
          <h2 className="font-sans text-copy font-semibold">Our mission</h2>
          <p className={`mt-3 text-ink ${statement}`}>
            To bring cold-pressed, stone-ground and unpolished food to every kitchen, and to say only
            what we can prove.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/pages/packing-table.webp"
          alt="Two people packing toor dal and tying a carton with jute string"
          width={1200}
          height={800}
          loading="lazy"
          className="aspect-[4/3] h-full w-full object-cover"
        />
      </div>

      <section aria-labelledby="rules" className="mt-16 lg:mt-24">
        <h2 id="rules" className="text-head">
          Six rules we keep
        </h2>
        <dl className="mt-8 rounded-[32px] bg-white px-6 py-4 md:px-12 md:py-8 lg:rounded-[40px]">
          {RULES.map((r) => (
            <div key={r.rule} className="grid gap-x-12 gap-y-1 py-4 md:grid-cols-[5fr_6fr] md:items-baseline md:py-5">
              <dt className="font-display text-title text-forest md:text-[2rem] md:leading-10">{r.rule}</dt>
              <dd className="text-pretty text-copy text-ink md:text-lead">{r.how}</dd>
            </div>
          ))}
        </dl>
      </section>

      <NextStory to={['farm', 'made']} />
    </StoryShell>
  );
}
