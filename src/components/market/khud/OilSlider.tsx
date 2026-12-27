'use client';

import { useState, type CSSProperties } from 'react';
import styles from '@/components/story/story.module.css';

const looks = [
  { upto: 25, colour: 'Deep gold', smell: 'Sharp, it stings a little' },
  { upto: 70, colour: 'Fading', smell: 'Getting faint' },
  { upto: 100, colour: 'Pale', smell: 'Almost none' },
] as const;

/** One bowl of mustard oil. Slide to refine it, and watch the colour and the smell go. */
export default function OilSlider() {
  const [by, setBy] = useState(0);
  const now = looks.find((l) => by <= l.upto)!;
  const photo = 'absolute inset-0 h-full w-full object-cover';
  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-card lg:aspect-[3/2]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/khud/oil-gold.webp"
          alt="A glass bowl of mustard oil"
          width={1200}
          height={800}
          loading="lazy"
          className={photo}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/home2/khud/oil-pale.webp"
          alt=""
          width={1200}
          height={800}
          loading="lazy"
          className={photo}
          style={{ opacity: by / 100 }}
        />
      </div>
      <label className="mt-6 block">
        <span className="flex justify-between text-copy font-semibold text-paper">
          <span>Kachi ghani</span>
          <span>Refined</span>
        </span>
        <input
          type="range"
          min={0}
          max={100}
          value={by}
          onChange={(e) => setBy(Number(e.target.value))}
          aria-label="Slide to refine the oil"
          aria-valuetext={`Colour: ${now.colour}. Smell: ${now.smell}.`}
          className={`${styles.turn} mt-1 h-12 w-full cursor-pointer`}
          style={{ '--done': `${by}%` } as CSSProperties}
        />
      </label>
      <dl className="mt-3 grid grid-cols-2 gap-6 text-paper">
        <div>
          <dt className="text-note">Colour</dt>
          <dd className="text-lead font-semibold !leading-7">{now.colour}</dd>
        </div>
        <div className="text-right">
          <dt className="text-note">Smell</dt>
          <dd className="text-lead font-semibold !leading-7">{now.smell}</dd>
        </div>
      </dl>
    </div>
  );
}
