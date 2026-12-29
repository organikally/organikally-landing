'use client';

import { useState } from 'react';
import AiLine from '@/components/ui/AiLine';

export type ShelfItem = {
  /** Where it stands on the photo, in percent from the left. */
  x: number;
  whole: string;
  refined: string;
  kept: string;
  lost: string;
};

/** The same shelf twice, one laid over the other. The handle wipes the refined one away. */
export default function Refined({ items }: { items: readonly ShelfItem[] }) {
  const [at, setAt] = useState(50);
  const photo = 'absolute inset-0 h-full w-full object-cover object-bottom';
  return (
    <div>
      <div className="relative aspect-[3/2] overflow-hidden rounded-card md:aspect-[2/1] lg:rounded-[40px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/story/shelf-whole.webp"
          srcSet="/media/story/shelf-whole-800.webp 800w, /media/story/shelf-whole.webp 1536w"
          sizes="(min-width: 1200px) 1120px, 100vw"
          alt="A kitchen shelf with desi khand, golden mustard oil, khapli atta, unpolished toor dal and gur"
          width={1536}
          height={1024}
          fetchPriority="high"
          className={photo}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/story/shelf-refined.webp"
          srcSet="/media/story/shelf-refined-800.webp 800w, /media/story/shelf-refined.webp 1536w"
          sizes="(min-width: 1200px) 1120px, 100vw"
          alt="The same shelf with white sugar, pale refined oil, maida, polished dal and sugar cubes"
          width={1536}
          height={1024}
          fetchPriority="high"
          className={photo}
          style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}
        />
        <p
          className={`absolute left-4 top-4 rounded-full bg-white px-4 py-2 text-note font-semibold text-ink transition-opacity md:left-6 md:top-6 md:text-copy ${
            at < 14 ? 'opacity-0' : ''
          }`}
        >
          Refined
        </p>
        <p
          className={`absolute right-4 top-4 rounded-full bg-yellow px-4 py-2 text-note font-semibold text-ink transition-opacity md:right-6 md:top-6 md:text-copy ${
            at > 86 ? 'opacity-0' : ''
          }`}
        >
          Organikally
        </p>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white"
          style={{ left: `${at}%` }}
        >
          <span className="absolute left-1/2 top-1/3 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg">
            <svg viewBox="0 0 24 24" className="h-7 w-7 text-ink" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 6l-6 6 6 6M15 6l6 6-6 6" />
            </svg>
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={at}
          onChange={(e) => setAt(Number(e.target.value))}
          aria-label="Slide between refined food and ours"
          aria-valuetext={`${100 - at}% of the shelf is ours`}
          className="wipe absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>

      <AiLine />

      <ul className="mt-4 space-y-3 md:relative md:mt-6 md:h-28 md:space-y-0">
        {items.map((it) => {
          const ours = it.x > at;
          return (
            <li
              key={it.whole}
              className="flex items-baseline justify-between gap-4 md:absolute md:block md:w-[19%] md:-translate-x-1/2 md:text-center"
              style={{ left: `${it.x}%` }}
            >
              <span className="block text-copy font-semibold text-ink lg:text-lead">
                {ours ? it.whole : it.refined}
              </span>
              <span className="block text-right text-note text-ink md:mt-1 md:text-center md:text-copy">
                {ours ? it.kept : it.lost}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
