import type { Metadata } from 'next';
import { Download, Mail } from 'lucide-react';
import SeeAll from '@/components/market/SeeAll';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import { BTN_PRIMARY } from '@/components/store/ui/styles';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'News & media',
  description:
    'Organikally logos, colours, product photos and a short description for press and partners, ready to download, and how to reach us.',
  alternates: { canonical: '/news/' },
};

// Everything offered here is a real file on this site. There is no press coverage yet, so the
// page does not pretend there is.
const LOGOS = [
  { file: 'organikally-logo.png', name: 'Logo for light grounds', ground: 'bg-white' },
  { file: 'organikally-logo-light.png', name: 'Logo for dark grounds', ground: 'bg-forest' },
];

const PHOTOS = [
  { file: 'toor-dal', name: 'Toor dal' },
  { file: 'khapli-atta', name: 'Khapli atta' },
  { file: 'mustard-oil', name: 'Mustard oil' },
  { file: 'desi-khand', name: 'Desi khand' },
];

const COLOURS = [
  { name: 'Forest', hex: '#1E472B', className: 'bg-forest text-paper' },
  { name: 'Haldi', hex: '#E3BC62', className: 'bg-market-haldi text-ink' },
  { name: 'Rajma', hex: '#6E2B25', className: 'bg-market-rajma text-paper' },
  { name: 'Pista', hex: '#DDE7DA', className: 'bg-market-pista text-ink' },
];

const label =
  'mt-3 flex items-center gap-2 text-copy font-semibold text-ink underline-offset-4 group-hover:underline';

export default function NewsPage() {
  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'News and media', path: '/news/' },
        ])}
      />
      <StoryTitle title="Writing about us?">
        Take what you need. For anything else, write to us and we will get back quickly.
      </StoryTitle>

      <div className="grid gap-4 md:grid-cols-2 md:gap-6">
        {LOGOS.map((l) => (
          <a key={l.file} href={`/press/${l.file}`} download className="group">
            <span className={`flex aspect-[2/1] items-center justify-center rounded-card p-8 ${l.ground}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/press/${l.file}`} alt="Organikally" width={805} height={200} className="w-3/4 max-w-sm" />
            </span>
            <span className={label}>
              <Download className="h-5 w-5 text-forest" aria-hidden="true" />
              {l.name}
            </span>
          </a>
        ))}
      </div>

      <section aria-labelledby="photos" className="mt-16 lg:mt-24">
        <h2 id="photos" className="text-head">
          Product photos
        </h2>
        <ul className="mt-8 grid grid-cols-2 gap-4 md:gap-6 lg:grid-cols-4">
          {PHOTOS.map((p) => (
            <li key={p.file}>
              <a href={`/press/${p.file}.jpg`} download className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/press/${p.file}.jpg`}
                  alt={`Organikally ${p.name}`}
                  width={1400}
                  height={1400}
                  loading="lazy"
                  className="aspect-square w-full rounded-[20px] object-cover"
                />
                <span className={label}>
                  <Download className="h-5 w-5 text-forest" aria-hidden="true" />
                  {p.name}
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="about" className="mt-16 grid gap-8 lg:mt-24 lg:grid-cols-2 lg:gap-12">
        <div>
          <h2 id="about" className="text-head">
            In one line
          </h2>
          <p className="mt-6 text-pretty text-lead text-ink">
            Organikally sells the staples of an Indian kitchen before refining: cold-pressed mustard
            oil, stone-ground khapli atta, unpolished dal, gur and desi khand.
          </p>
          <p className="mt-4 text-copy text-ink">
            The name has two Ls. The web address, organikaly.com, has one.
          </p>
          <a
            href={`mailto:${site.email}?subject=${encodeURIComponent('Media enquiry')}`}
            className={`${BTN_PRIMARY} mt-8`}
          >
            <Mail className="h-5 w-5" aria-hidden="true" />
            Write to us
          </a>
        </div>
        <ul className="grid grid-cols-2 overflow-hidden rounded-[32px] lg:rounded-[40px]">
          {COLOURS.map((c) => (
            <li key={c.hex} className={`flex aspect-[3/2] flex-col justify-end p-6 ${c.className}`}>
              <span className="font-display text-title">{c.name}</span>
              <span className="tnum text-copy">{c.hex}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-[32px] bg-market-pista p-6 md:p-12 lg:mt-24 lg:rounded-[40px]">
        <div>
          <h2 className="text-head">What is new</h2>
          <p className="mt-3 text-copy text-ink md:text-lead">New stories go in the kitchen journal first.</p>
        </div>
        <SeeAll href="/journal/" label="Read the journal" />
      </section>
    </StoryShell>
  );
}
