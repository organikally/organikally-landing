import type { ReactNode } from 'react';
import { stepTime, stepTimeLabel, timeLabel } from '@/lib/recipes/time';
import BackLink from '@/components/store/ui/BackLink';
import PageVideo from '@/components/read/PageVideo';
import AiLine from '@/components/ui/AiLine';
import type { PageVideoData } from '@/lib/videos';
import CookMode from './CookMode';
import Dial from './Dial';
import Ingredients from './Ingredients';

export type RecipePage = {
  title: string;
  lead: ReactNode;
  hero: { src: string; srcSet?: string; alt: string };
  prep: number;
  cook: number;
  servings: number;
  groups: { heading?: string | null; items: string[] }[];
  steps: { text: string; image: string | null; alt: string }[];
  tips: string[];
  aiPictures?: boolean;
  video?: PageVideoData | null;
};

/** The whole wait as one bar: how much is chopping, how much is cooking. */
function TimeBar({ prep, cook }: { prep: number; cook: number }) {
  const parts = [
    { label: 'Prep', min: prep, className: 'bg-market-haldi' },
    { label: 'Cook', min: cook, className: 'bg-yellow' },
  ].filter((p) => p.min > 0);
  return (
    <div className="flex gap-1.5">
      {parts.map((p) => (
        <p
          key={p.label}
          className={`tnum min-w-[7.5rem] rounded-xl px-3 py-2 text-note font-semibold text-ink ${p.className}`}
          style={{ flexGrow: p.min, flexBasis: 0 }}
        >
          {p.label}
          <span className="block whitespace-nowrap font-normal">{timeLabel(p.min)}</span>
        </p>
      ))}
    </div>
  );
}

/** A recipe you can follow by looking: the dish, what goes in, then a photo for every step. */
export default function RecipeView({
  recipe: r,
  children,
}: {
  recipe: RecipePage;
  children?: ReactNode;
}) {
  // The last row of steps is filled by the tips, or by the finished dish.
  const wide = (3 - (r.steps.length % 3)) % 3;
  const narrow = r.steps.length % 2;
  const span = `${narrow ? '' : 'sm:col-span-2'} ${['lg:col-span-3', 'lg:col-span-1', 'lg:col-span-2'][wide]}`;

  return (
    <article className="mx-auto max-w-container px-5 pb-24 md:px-10">
      <BackLink href="/recipes/">All recipes</BackLink>

      <header className="mt-4 grid grid-cols-1 items-center gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
        <div>
          <h1 className="text-pretty text-head">{r.title}</h1>
          <div className="mt-4 text-pretty text-lead text-ink">{r.lead}</div>
          <div className="mt-8 flex items-center gap-4">
            <Dial minutes={r.prep + r.cook} className="h-14 w-14" />
            <p className="tnum text-[2rem] font-semibold leading-10 text-ink">
              {timeLabel(r.prep + r.cook)}
            </p>
            <p className="tnum ml-auto text-lead text-ink">Serves {r.servings}</p>
          </div>
          <div className="mt-4">
            <TimeBar prep={r.prep} cook={r.cook} />
          </div>
          <div className="mt-8">
            <CookMode title={r.title} steps={r.steps.map(({ text, image }) => ({ text, image }))} />
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={r.hero.src}
          srcSet={r.hero.srcSet}
          sizes={r.hero.srcSet ? '(min-width: 1024px) 50vw, 100vw' : undefined}
          alt={r.hero.alt}
          width={1300}
          height={866}
          fetchPriority="high"
          className="order-first aspect-[3/2] w-full rounded-card object-cover lg:order-last lg:rounded-[40px]"
        />
      </header>

      <div className="mt-12 lg:mt-20">
        <Ingredients groups={r.groups} servings={r.servings} />
      </div>

      {r.video && (
        <div className="mx-auto -mb-10 mt-16 max-w-4xl lg:mt-24">
          <PageVideo video={r.video} />
        </div>
      )}

      <section aria-labelledby="method" className="mt-16 lg:mt-24">
        <h2 id="method" className="text-head">
          Step by step
        </h2>
        {r.aiPictures && <AiLine />}
        <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {r.steps.map((s, i) => {
            const time = stepTime(s.text);
            return (
              <li
                key={s.text}
                id={`step-${i + 1}`}
                className="scroll-mt-28 overflow-hidden rounded-card bg-white"
              >
                <div className="relative">
                  {s.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={s.image}
                      alt={s.alt}
                      width={506}
                      height={380}
                      loading="lazy"
                      className="aspect-[4/3] w-full object-cover"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className={`tnum flex h-12 w-12 items-center justify-center rounded-full bg-yellow text-title font-semibold text-ink ${
                      s.image ? 'absolute -bottom-4 left-6' : 'ml-6 mt-6'
                    }`}
                  >
                    {i + 1}
                  </span>
                  {time && (
                    <span
                      className={`tnum items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-note font-semibold text-ink ${
                        s.image
                          ? 'absolute right-3 top-3 flex shadow-md'
                          : 'absolute right-6 top-8 inline-flex'
                      }`}
                    >
                      <Dial minutes={time.to} />
                      {stepTimeLabel(time)}
                    </span>
                  )}
                </div>
                <p className={`px-6 pb-6 text-copy text-ink ${s.image ? 'pt-8' : 'pt-4'}`}>
                  {s.text}
                </p>
              </li>
            );
          })}
          {(r.tips.length > 0 || wide > 0) && (
            <li role="none" className={`list-none overflow-hidden rounded-card ${span}`}>
              {r.tips.length > 0 ? (
                <div className="flex h-full flex-col justify-center bg-market-haldi p-6 md:p-10">
                  <h3 className="text-title">Kitchen tips</h3>
                  <ul className="mt-4 space-y-4 text-copy text-ink">
                    {r.tips.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={r.hero.src}
                  alt=""
                  width={1300}
                  height={866}
                  loading="lazy"
                  className="aspect-[3/2] h-full w-full object-cover"
                />
              )}
            </li>
          )}
        </ol>
      </section>

      {children}
    </article>
  );
}
