'use client';

import { useState } from 'react';

const blocks = [
  {
    key: 'pale',
    name: 'The pale one',
    tag: 'Pale and even',
    said: 'Most people do. But gur this pale and even may have been bleached, so ask how it was made.',
  },
  {
    key: 'brown',
    name: 'The brown one',
    tag: 'Brown and grainy',
    said: 'Good eye. Cane juice turns brown by itself as it boils, and sets a little rough.',
  },
] as const;

/** Two blocks of gur and one question. Picking either one tells the story. */
export default function PickGur() {
  const [pick, setPick] = useState<(typeof blocks)[number]['key'] | null>(null);
  const said = blocks.find((b) => b.key === pick)?.said;
  return (
    <div>
      <div className="relative overflow-hidden rounded-card lg:rounded-[40px]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/khud/gur.webp"
          srcSet="/media/home2/khud/gur-800.webp 800w, /media/home2/khud/gur.webp 1536w"
          sizes="(min-width: 1200px) 1000px, 100vw"
          alt="Two blocks of gur side by side, one pale yellow and one deep brown"
          width={1536}
          height={1024}
          loading="lazy"
          className="aspect-[3/2] w-full object-cover object-bottom md:aspect-video"
        />
        <div className="absolute inset-0 grid grid-cols-2">
          {blocks.map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={() => setPick(b.key)}
              aria-pressed={pick === b.key}
              aria-label={b.name}
              className="group flex items-end justify-center pb-4 md:pb-8"
            >
              <span
                className={`rounded-full px-4 py-2 text-note font-semibold shadow-md transition md:px-6 md:py-3 md:text-copy ${
                  pick === b.key
                    ? 'bg-forest text-paper'
                    : 'bg-white text-ink group-hover:bg-yellow'
                }`}
              >
                {pick ? b.tag : b.name}
              </span>
            </button>
          ))}
        </div>
      </div>
      <p
        aria-live="polite"
        className="mx-auto mt-6 min-h-24 max-w-xl text-pretty text-center text-lead text-ink md:min-h-16"
      >
        {said ?? 'Tap the one you would bring home.'}
      </p>
    </div>
  );
}
