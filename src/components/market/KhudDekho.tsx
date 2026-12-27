import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import DalThali from './khud/DalThali';
import Lens from './khud/Lens';
import OilSlider from './khud/OilSlider';
import PickGur from './khud/PickGur';

const chapters = [
  { id: 'patthar', name: 'Patthar', of: 'in the atta', image: '/media/home2/proof-1.webp' },
  { id: 'no-heat', name: 'No heat', of: 'in the oil', image: '/media/home2/proof-2.webp' },
  { id: 'no-sulphur', name: 'No sulphur', of: 'in the gur', image: '/media/home2/proof-3.webp' },
  { id: 'unpolished', name: 'Unpolished', of: 'dal', image: '/media/home2/proof-4.webp' },
];

/** The plant the food comes from, standing at the head of its story. */
function Plant({ art, className = '' }: { art: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/media/story/crop-${art}.webp`}
      alt=""
      width={240}
      height={260}
      loading="lazy"
      className={`h-24 w-auto lg:h-32 ${className}`}
    />
  );
}

/** The path from one story to the next. Phones run straight down, so they need none. */
function Path({ d }: { d: string }) {
  return (
    <svg
      viewBox="0 0 1200 160"
      aria-hidden="true"
      className="mx-auto hidden h-40 w-full max-w-[1200px] text-forest/40 lg:block"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeDasharray="2 12"
    >
      <path d={d} />
    </svg>
  );
}

/** What to do in your own kitchen, and where to buy it. */
function AtHome({
  children,
  href,
  label,
  onDark = false,
}: {
  children: React.ReactNode;
  href: string;
  label: string;
  onDark?: boolean;
}) {
  return (
    <>
      <p className={`mt-6 text-pretty text-copy lg:text-lead ${onDark ? 'text-paper' : 'text-ink'}`}>
        <b className="font-semibold">At home:</b> {children}
      </p>
      <Link
        href={href}
        className={`mt-6 inline-flex min-h-12 items-center gap-2 text-copy font-semibold underline-offset-4 hover:underline ${
          onDark ? 'text-market-haldi' : 'text-forest'
        }`}
      >
        {label}
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </>
  );
}

/** Four claims people make about good food, and a way to check each one yourself. */
export default function KhudDekho() {
  return (
    <section aria-labelledby="khud">
      <div className="mx-auto max-w-[1200px] px-4 lg:px-6">
        <div className="grid items-end gap-8 pb-8 md:grid-cols-[1fr_auto] md:pb-0">
          <div className="pb-2 md:pb-12">
            <h2 id="khud" className="khud-sign">
              <span>Bolna kya,</span>
              <span>khud dekho!</span>
            </h2>
            <p className="mt-8 max-w-xl text-pretty text-lead text-ink">
              Anyone can print a claim on a packet. Here are four, and how to check each one with
              your own eyes, nose and hands.
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/art-basket.webp"
            alt=""
            width={640}
            height={1028}
            loading="lazy"
            className="hidden h-80 w-auto justify-self-end md:block lg:mr-16 lg:h-[26rem]"
          />
        </div>
        <ol className="grid grid-cols-2 gap-x-4 gap-y-6 border-t-2 border-dashed border-forest/30 pt-8 md:grid-cols-4">
          {chapters.map((c) => (
            <li key={c.id}>
              <a href={`#${c.id}`} className="group flex items-center gap-2 md:gap-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={c.image}
                  alt=""
                  width={160}
                  height={160}
                  loading="lazy"
                  className="h-14 w-14 shrink-0 rounded-full object-cover md:h-16 md:w-16 transition-transform duration-300 ease-brand group-hover:scale-105 lg:h-20 lg:w-20"
                />
                <span>
                  <span className="block text-copy font-semibold text-ink underline-offset-4 group-hover:underline max-[359px]:text-note lg:text-lead lg:!leading-7">
                    {c.name}
                  </span>
                  <span className="block text-note text-ink-muted lg:text-copy">{c.of}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>

      <article
        id="patthar"
        aria-labelledby="patthar-title"
        className="mx-auto mt-20 max-w-[1200px] scroll-mt-28 px-4 lg:mt-32 lg:px-6"
      >
        <div className="grid gap-4 md:grid-cols-[5fr_7fr] md:items-end md:gap-12">
          <div className="flex items-end gap-4">
            <Plant art="khapli" />
            <h3 id="patthar-title" className="text-head">
              Patthar
            </h3>
          </div>
          <p className="text-pretty text-lead text-ink">
            Our khapli is ground between two stones, grain and all. The brown skin goes in with the
            rest, so the atta has specks. Move the glass and find them.
          </p>
        </div>
        <div className="mt-8 lg:mt-10">
          <Lens />
        </div>
        <div className="md:ml-auto md:w-7/12 md:pl-5">
          <AtHome href="/store/maharashtra-khapli-atta-5kg/" label="See khapli atta">
            rub a pinch on a sheet of white paper. The brown specks are bran. Maida has none.
          </AtHome>
        </div>
      </article>

      <Path d="M600 12C600 90 770 60 770 150" />
      <article
        id="no-heat"
        aria-labelledby="no-heat-title"
        className="mt-20 scroll-mt-28 bg-forest-deep py-16 text-paper lg:mt-0 lg:py-28"
      >
        <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-4 lg:grid-cols-[7fr_5fr] lg:gap-20 lg:px-6">
          <OilSlider />
          <div className="order-first lg:order-none">
            <Plant art="mustard" />
            <h3 id="no-heat-title" className="mt-4 text-head !text-paper">
              No heat
            </h3>
            <p className="mt-4 text-pretty text-lead">
              A ghani only crushes the seed. Refining goes further: the colour is bleached out, then
              the oil is heated above 200°C to take the smell away.
            </p>
            <AtHome href="/store/cold-pressed-yellow-mustard-oil-1l/" label="See mustard oil" onDark>
              open the bottle and smell it. Kachi ghani oil goes straight up your nose.
            </AtHome>
          </div>
        </div>
      </article>

      <Path d="M770 8C770 90 600 60 600 148" />
      <article
        id="no-sulphur"
        aria-labelledby="no-sulphur-title"
        className="mx-auto mt-20 max-w-[1000px] scroll-mt-28 px-4 text-center lg:mt-0"
      >
        <Plant art="cane" className="mx-auto" />
        <h3 id="no-sulphur-title" className="mt-4 text-head">
          No sulphur
        </h3>
        <p className="mx-auto mb-8 mt-4 max-w-2xl text-pretty text-lead text-ink lg:mb-10">
          Gur is only cane juice, boiled in an open pan until it sets. Some makers bleach it,
          because pale gur looks cleaner. Which of these two would you pick?
        </p>
        <PickGur />
        <AtHome href="/store/organic-jaggery-gur-1kg/" label="See our gur">
          break a piece and look inside. Colour is a hint, not proof, so read the packet too.
        </AtHome>
      </article>

      <Path d="M600 12C600 100 90 40 90 150" />
      <article
        id="unpolished"
        aria-labelledby="unpolished-title"
        className="mx-auto mt-20 grid max-w-[1200px] scroll-mt-28 items-center gap-10 px-4 lg:mt-0 lg:grid-cols-[5fr_7fr] lg:gap-20 lg:px-6"
      >
        <div>
          <Plant art="toor" />
          <h3 id="unpolished-title" className="mt-4 text-head">
            Unpolished
          </h3>
          <p className="mt-4 text-pretty text-lead text-ink">
            Polishing rubs dal with water, oil or powder until it shines. Ours is cleaned and split,
            and then we stop. Slide the shine off and see.
          </p>
          <AtHome href="/store/organic-toor-arhar-dal-1kg/" label="See toor dal">
            rub a few grains in your palm. Unpolished dal feels dry and a little rough.
          </AtHome>
        </div>
        <DalThali />
      </article>
    </section>
  );
}
