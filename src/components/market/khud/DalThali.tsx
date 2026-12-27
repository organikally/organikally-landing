'use client';

import { useState } from 'react';

/** One thali of toor dal. The handle wipes the polish off it. */
export default function DalThali() {
  const [at, setAt] = useState(50);
  const photo = 'absolute inset-0 h-full w-full object-cover';
  return (
    <div className="mx-auto w-full max-w-[34rem]">
      <div className="relative aspect-square overflow-hidden rounded-full">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/khud/dal-dull.webp"
          alt="A brass thali of unpolished toor dal, dull and uneven"
          width={1000}
          height={1000}
          loading="lazy"
          className={photo}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/khud/dal-shiny.webp"
          alt="The same thali with polished dal, pale and shiny"
          width={1000}
          height={1000}
          loading="lazy"
          className={photo}
          style={{ clipPath: `inset(0 ${100 - at}% 0 0)` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-1 -translate-x-1/2 bg-white"
          style={{ left: `${at}%` }}
        >
          <span className="absolute left-1/2 top-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white shadow-lg">
            <svg
              viewBox="0 0 24 24"
              className="h-7 w-7 text-ink"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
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
          aria-label="Slide between polished and unpolished dal"
          aria-valuetext={`${100 - at}% of the thali is unpolished`}
          className="wipe absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0"
        />
      </div>
      <div className="mt-4 flex justify-between text-copy font-semibold text-ink" aria-hidden="true">
        <span className={at < 8 ? 'opacity-40' : ''}>Polished</span>
        <span className={at > 92 ? 'opacity-40' : ''}>Unpolished</span>
      </div>
    </div>
  );
}
