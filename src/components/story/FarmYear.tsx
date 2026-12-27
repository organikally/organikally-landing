'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, Sprout, Wheat } from 'lucide-react';
import {
  FIELD_NOTES,
  MONTHS,
  crops,
  monthInIndia,
  seasonOf,
  stagesIn,
  type Season,
  type Stage,
} from '@/lib/story/crops';

const FARM: Record<Season, string> = {
  winter: 'The farm in winter: mustard in yellow flower and young green wheat',
  harvest: 'The farm at harvest: mustard bundles and farmers cutting golden wheat',
  summer: 'The farm in May: bare fields resting, a farmer in the shade of the neem',
  monsoon: 'The farm in the rain: farmers sowing, rows of small green dal plants',
  autumn: 'The farm in November: ploughed fields being sown beside tall toor plants',
};
const SEASONS = Object.keys(FARM) as Season[];

const LOOK: Record<Stage, { label: string; cell: string }> = {
  sow: { label: 'Sowing', cell: 'bg-market-rajma text-white' },
  grow: { label: 'Growing', cell: 'bg-[#4E8B57] text-white' },
  cut: { label: 'Cutting', cell: 'bg-yellow text-ink' },
};

function Mark({ stage }: { stage: Stage }) {
  const size = 'h-3.5 w-3.5 md:h-5 md:w-5';
  if (stage === 'grow') return <Sprout className={size} strokeWidth={2} aria-hidden="true" />;
  if (stage === 'cut') return <Wheat className={size} strokeWidth={2} aria-hidden="true" />;
  // Seeds dropping in a row.
  return (
    <svg viewBox="0 0 20 20" className={size} fill="currentColor" aria-hidden="true">
      <circle cx="5" cy="6" r="2" />
      <circle cx="10" cy="13" r="2" />
      <circle cx="15" cy="6" r="2" />
    </svg>
  );
}

const list = (months: readonly number[]) =>
  new Intl.ListFormat('en', { type: 'conjunction' }).format(months.map((m) => MONTHS[m - 1]!));

const COLUMNS = 'grid grid-cols-12 gap-0.5 md:gap-1';
const ROW = 'md:grid md:grid-cols-[13rem_1fr] md:items-center md:gap-6';

/** One farm and six crops through the year. Choosing a month changes the farm and lights its column. */
export default function FarmYear({ month: served }: { month: number }) {
  const [month, setMonth] = useState(served);
  // The page can be served from a store made last month, so the visitor's own clock decides.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setMonth(monthInIndia());
    setReady(true);
  }, []);

  const season = seasonOf(month);
  const step = (by: number) => setMonth(((month - 1 + by + 12) % 12) + 1);
  const arrow =
    'absolute bottom-4 flex h-12 w-12 items-center justify-center rounded-full bg-white text-ink shadow-md transition hover:bg-yellow active:scale-95 md:bottom-6';

  return (
    <div>
      <div className="relative overflow-hidden rounded-card bg-market-pista lg:rounded-[40px]">
        {SEASONS.filter((s) => ready || s === season).map((s) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={s}
            src={`/media/story/farm-${s}.webp`}
            srcSet={`/media/story/farm-${s}-800.webp 800w, /media/story/farm-${s}.webp 1536w`}
            sizes="(min-width: 1200px) 1120px, 100vw"
            alt={s === season ? FARM[s] : ''}
            aria-hidden={s !== season}
            width={1536}
            height={1024}
            fetchPriority={s === season ? 'high' : 'low'}
            className={`aspect-[4/3] w-full object-cover transition-opacity duration-700 motion-reduce:transition-none md:aspect-[2/1] ${
              s === season ? 'relative opacity-100' : 'absolute inset-0 h-full opacity-0'
            }`}
          />
        ))}
        <button type="button" onClick={() => step(-1)} aria-label="Month before" className={`${arrow} left-4 md:left-6`}>
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <button type="button" onClick={() => step(1)} aria-label="Next month" className={`${arrow} right-4 md:right-6`}>
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      <div className="mt-6 min-h-28 md:mt-8 md:min-h-24" aria-live="polite">
        <h2 className="text-title md:text-head">{MONTHS[month - 1]}</h2>
        <p className="mt-2 text-pretty text-lead text-ink">{FIELD_NOTES[month - 1]}</p>
      </div>

      <div className="mt-6 rounded-card bg-white p-4 md:p-8">
        <div className={ROW}>
          <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-2 md:mb-0 md:block md:space-y-1">
            {(Object.keys(LOOK) as Stage[]).map((s) => (
              <li key={s} className="flex items-center gap-2 text-note text-ink">
                <span className={`flex h-6 w-6 items-center justify-center rounded-md ${LOOK[s].cell}`}>
                  <Mark stage={s} />
                </span>
                {LOOK[s].label}
              </li>
            ))}
          </ul>
          <div role="group" aria-label="Choose a month" className={COLUMNS}>
            {MONTHS.map((name, i) => {
              const on = month === i + 1;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  aria-label={name}
                  onClick={() => setMonth(i + 1)}
                  className={`flex h-12 items-center justify-center rounded-lg text-note font-semibold transition md:text-copy ${
                    on ? 'bg-forest text-paper' : 'text-ink hover:bg-market-wheat'
                  }`}
                >
                  <span className="md:hidden">{name[0]}</span>
                  <span className="hidden md:inline">{name.slice(0, 3)}</span>
                </button>
              );
            })}
          </div>
        </div>

        <ul className="mt-6 space-y-6 md:mt-4 md:space-y-3">
          {crops.map((c) => (
            <li key={c.key} className={ROW}>
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/media/story/crop-${c.key}.webp`}
                  alt=""
                  width={224}
                  height={224}
                  loading="lazy"
                  className="h-14 w-14 shrink-0 object-contain md:h-20 md:w-20"
                />
                <div>
                  <h3 className="font-sans text-copy font-semibold !leading-6 !text-ink">{c.name}</h3>
                  <Link
                    href={c.href}
                    className="inline-block py-1 text-note text-forest underline underline-offset-4 hover:text-ink"
                  >
                    {c.makes}
                  </Link>
                </div>
                <p className="sr-only">
                  Sown in {list(c.sow)}. Cut in {list(c.cut)}.
                </p>
              </div>
              <div className={`mt-2 md:mt-0 ${COLUMNS}`} aria-hidden="true">
                {MONTHS.map((name, i) => {
                  const now = stagesIn(c, i + 1);
                  const on = month === i + 1;
                  return (
                    <span
                      key={name}
                      className={`flex h-10 flex-col overflow-hidden rounded-lg transition-opacity duration-300 md:h-14 ${
                        on ? 'ring-[3px] ring-forest ring-offset-1' : 'opacity-60'
                      } ${now.length === 0 ? 'bg-market-ground' : ''}`}
                    >
                      {now.map((s) => (
                        <span
                          key={s}
                          className={`flex flex-1 items-center justify-center ${LOOK[s].cell}`}
                        >
                          <Mark stage={s} />
                        </span>
                      ))}
                    </span>
                  );
                })}
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-note text-ink-muted">
          These are the usual months. They move by a few weeks with the state, the seed and the rain.
        </p>
      </div>
    </div>
  );
}
