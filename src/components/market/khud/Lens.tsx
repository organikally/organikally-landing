'use client';

import { useRef, useState } from 'react';

// The glass stays on the atta: left of this is the stone.
const STONE = 0.46;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Fresh atta beside the chakki, and a magnifying glass to find the bran in it. */
export default function Lens() {
  const [at, setAt] = useState({ x: 0.66, y: 0.5 });
  const box = useRef<HTMLDivElement>(null);

  const move = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    setAt({
      x: clamp((e.clientX - r.left) / r.width, STONE, 0.92),
      y: clamp((e.clientY - r.top) / r.height, 0.12, 0.88),
    });
  };
  const onKey = (e: React.KeyboardEvent) => {
    const by = {
      ArrowLeft: [-0.05, 0],
      ArrowRight: [0.05, 0],
      ArrowUp: [0, -0.08],
      ArrowDown: [0, 0.08],
    }[e.key];
    if (!by) return;
    e.preventDefault();
    setAt((a) => ({ x: clamp(a.x + by[0]!, STONE, 0.92), y: clamp(a.y + by[1]!, 0.12, 0.88) }));
  };

  const photo = 'absolute inset-0 h-full w-full object-cover object-[22%_50%]';
  return (
    <div
      ref={box}
      onPointerDown={move}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse' || e.buttons) move(e);
      }}
      className="relative aspect-[4/5] touch-pan-y select-none overflow-hidden rounded-card md:aspect-[2/1] lg:rounded-[40px]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/home2/khud/atta.webp"
        srcSet="/media/home2/khud/atta-800.webp 800w, /media/home2/khud/atta.webp 1536w"
        sizes="(min-width: 1200px) 1200px, 100vw"
        alt="A stone chakki with fresh khapli atta spilling out beside it"
        width={1536}
        height={1024}
        loading="lazy"
        draggable={false}
        className={photo}
      />
      <div
        role="group"
        tabIndex={0}
        aria-label="Magnifying glass over the atta. Move it with the arrow keys."
        onKeyDown={onKey}
        className="khud-glass"
        style={{ left: `${at.x * 100}%`, top: `${at.y * 100}%` }}
      >
        <span className="absolute inset-0 overflow-hidden rounded-full">
          {/* A real close-up, sliding as the glass moves. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/khud/atta-close.webp"
            alt=""
            width={900}
            height={900}
            loading="lazy"
            draggable={false}
            className="absolute h-[300%] w-[300%] max-w-none object-cover"
            style={{ left: `${-at.x * 200}%`, top: `${-at.y * 200}%` }}
          />
        </span>
      </div>
    </div>
  );
}
