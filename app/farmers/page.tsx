import type { Metadata } from 'next';
import { Mail } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import { photoOf } from '@/components/market/data';
import { BTN_PRIMARY } from '@/components/store/ui/styles';
import FarmYear from '@/components/story/FarmYear';
import NextStory from '@/components/story/NextStory';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import { supportEmail } from '@/lib/legal';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { getLegal } from '@/lib/store/api';
import { monthInIndia } from '@/lib/story/crops';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'The Farmer’s Year: When Mustard, Wheat, Dal and Cane Grow',
  description:
    'What Indian farmers sow, grow and cut in each month of the year, for the mustard, khapli wheat, toor, moong, rajma and sugarcane behind your kitchen staples.',
  alternates: { canonical: '/farmers/' },
};

// We have no photographs or names of growers yet, so the page shows the farming year and
// says plainly that the frames are empty. No invented people, villages, quotes or prices paid.
export default async function FarmersPage() {
  const email = supportEmail(await getLegal());
  const letter = `mailto:${email}?subject=${encodeURIComponent('Growing for Organikally')}&body=${encodeURIComponent(
    'I grow (or work with people who grow):\nVillage and district:\nPhone:\n',
  )}`;

  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Our story', path: '/about/' },
          { name: 'The farmer’s year', path: '/farmers/' },
        ])}
      />
      <StoryTitle title="Kisan ka saal">
        Your toor dal stood in a field for about six months. Pick a month and see what is growing.
      </StoryTitle>
      <FarmYear month={monthInIndia()} />

      <section
        aria-labelledby="khapli"
        className="mt-16 grid grid-cols-1 items-center overflow-hidden rounded-card bg-market-haldi lg:mt-24 lg:grid-cols-2 lg:rounded-[40px]"
      >
        <div className="p-6 py-10 md:p-12">
          <h2 id="khapli" className="text-balance text-[clamp(1.75rem,1.2rem+1.9vw,2.75rem)] leading-[1.2] !text-ink">
            Fairness for farmers, goodness for you.
          </h2>
          <p className="mt-6 max-w-md text-pretty text-lead text-ink">
            That line is printed on every bag of our khapli atta. The wheat inside is grown in
            Maharashtra.
          </p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={photoOf('maharashtra-khapli-atta-5kg', '')}
          alt="A bag of Maharashtra Khapli Atta"
          width={640}
          height={640}
          loading="lazy"
          className="aspect-square h-full w-full object-cover lg:aspect-auto"
        />
      </section>

      <section aria-labelledby="frames" className="mt-16 lg:mt-24">
        <div className="relative overflow-hidden rounded-card lg:rounded-[40px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/story/frames.webp"
            srcSet="/media/story/frames-800.webp 800w, /media/story/frames.webp 1536w"
            sizes="(min-width: 1200px) 1120px, 100vw"
            alt="Three empty wooden photo frames hung with marigolds on a farmhouse wall"
            width={1536}
            height={1024}
            loading="lazy"
            className="aspect-[4/3] w-full object-cover md:aspect-[2/1]"
          />
        </div>
        <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-12">
          <h2 id="frames" className="text-head">
            These frames are for our farmers.
          </h2>
          <div>
            <p className="text-pretty text-lead text-ink">
              They are empty because we have not taken the photographs yet. We will not hang a
              stranger’s face here. Names and faces go up when the growers say yes.
            </p>
            <a href={letter} className={`${BTN_PRIMARY} mt-6`}>
              <Mail className="h-5 w-5" aria-hidden="true" />
              Grow with us
            </a>
            <p className="mt-3 text-note text-ink">
              Mustard, wheat, dal or cane. Write to {email}
            </p>
          </div>
        </div>
      </section>

      <NextStory to={['made', 'shop']} />
    </StoryShell>
  );
}
