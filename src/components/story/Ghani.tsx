'use client';

import { useRef, useState, type CSSProperties } from 'react';
import styles from './story.module.css';

// Yellow mustard gives up about a third of its weight in a cold press, so a litre
// (910 g, as printed on the bottle) takes a little under three kilos of seed.
const SEED_G = 2700;
const OIL_ML = 1000;
const TURNS = 4;
// Where the oil stands in the bottle drawing, in percent from its top.
const OIL_TOP = 40;
const OIL_FLOOR = 100;

const art = (name: string) => `/media/story/${name}.webp`;

/** The kolhu from above. Pull the bullock round, or use the slider: seed goes down, oil goes up. */
export default function Ghani() {
  const [done, setDone] = useState(0); // 0 to 1
  const wheel = useRef<HTMLDivElement>(null);
  const last = useRef<number | null>(null);

  const angleOf = (e: React.PointerEvent) => {
    const box = wheel.current!.getBoundingClientRect();
    return Math.atan2(
      e.clientY - (box.top + box.height / 2),
      e.clientX - (box.left + box.width / 2),
    );
  };
  const onMove = (e: React.PointerEvent) => {
    if (last.current == null) return;
    const now = angleOf(e);
    // The short way round, so crossing the back of the circle does not count as a full turn.
    const by = Math.atan2(Math.sin(now - last.current), Math.cos(now - last.current));
    last.current = now;
    setDone((d) => Math.min(1, Math.max(0, d + by / (TURNS * 2 * Math.PI))));
  };
  const stop = () => {
    last.current = null;
  };

  const oil = Math.round((done * OIL_ML) / 50) * 50;
  const seed = Math.round(((1 - done) * SEED_G) / 100) / 10;

  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[7fr_5fr] lg:gap-12">
      <div>
        <div
          ref={wheel}
          className="relative mx-auto aspect-square w-full max-w-[34rem] select-none rounded-full bg-[#C9A273]"
          aria-hidden="true"
        >
          {/* The path the bullock has worn into the yard. */}
          <div className="absolute inset-[3%] rounded-full border-[clamp(3rem,9vw,5.5rem)] border-[#B58A59]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={art('ghani-mortar')}
            alt=""
            draggable={false}
            className="absolute left-1/2 top-1/2 w-[36%] -translate-x-1/2 -translate-y-1/2"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ transform: `rotate(${done * TURNS * 360}deg)` }}
          >
            {/* Placed so the middle of the pestle is the middle of the circle. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={art('ghani-beam')}
              alt=""
              draggable={false}
              // Only the bullock takes hold of a finger, so the page still scrolls over the yard.
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                last.current = angleOf(e);
              }}
              onPointerMove={onMove}
              onPointerUp={stop}
              onPointerCancel={stop}
              className="pointer-events-auto absolute left-[45.95%] top-[25.8%] w-[52%] max-w-none cursor-grab touch-none active:cursor-grabbing"
            />
          </div>
        </div>
      </div>

      <div>
        <div className="grid grid-cols-2 items-end gap-6 text-center">
          <div>
            <div className="flex h-44 items-end justify-center md:h-56">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={art('ghani-seed')}
                alt=""
                className="w-full max-w-44 origin-bottom"
                style={{ transform: `scale(${(0.25 + 0.75 * Math.sqrt(1 - done)).toFixed(3)})` }}
              />
            </div>
            <p className="tnum mt-3 text-title text-paper">{seed ? seed.toFixed(1) : 0} kg</p>
            <p className="text-copy text-paper">seed</p>
          </div>
          <div>
            <div className="relative mx-auto h-44 w-fit md:h-56">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={art('ghani-bottle-empty')} alt="" className="h-full w-auto" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={art('ghani-bottle-full')}
                alt=""
                className="absolute inset-0 h-full w-full"
                style={{ clipPath: `inset(${(OIL_FLOOR - done * (OIL_FLOOR - OIL_TOP)).toFixed(1)}% 0 0 0)` }}
              />
            </div>
            <p className="tnum mt-3 text-title text-paper">{oil} ml</p>
            <p className="text-copy text-paper">oil</p>
          </div>
        </div>
        <label className="mt-8 block">
          <span className="block text-copy font-semibold text-paper">Turn the ghani</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(done * 100)}
            onChange={(e) => setDone(Number(e.target.value) / 100)}
            aria-valuetext={`${seed.toFixed(1)} kilos of seed left, ${oil} millilitres of oil pressed`}
            className={`${styles.turn} mt-2 h-12 w-full cursor-pointer`}
            style={{ '--done': `${done * 100}%` } as CSSProperties}
          />
        </label>
        <p className="mt-2 text-note text-paper/85">
          About a third of the seed comes out as oil. The rest is khal, which cattle eat.
        </p>
      </div>
    </div>
  );
}
