'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { made, madeHref, type Tool } from '@/lib/story/made';

/** Left, top, right and bottom, in pixels of the painting. */
type Box = readonly [number, number, number, number];
type Place = { zone: Box; board: Box; worker: Box };

// The wide painting is for tablets and computers, the tall one for phones.
const WIDE = [1536, 992] as const;
const TALL = [1024, 2636] as const;

const signs: Record<Tool, { line: string; short: string; wide: Place; tall: Place }> = {
  chakki: {
    line: 'Khapli atta, ground whole between two stones.',
    short: 'Stone-ground atta',
    wide: { zone: [0, 366, 368, 992], board: [80, 387, 346, 502], worker: [0, 510, 400, 933] },
    tall: { zone: [0, 490, 1024, 946], board: [495, 572, 951, 733], worker: [0, 480, 480, 960] },
  },
  ghani: {
    line: 'Oil pressed slowly in a wooden ghani.',
    short: 'Slow-pressed oil',
    wide: { zone: [368, 366, 760, 992], board: [500, 387, 719, 502], worker: [318, 420, 740, 843] },
    tall: { zone: [0, 946, 1024, 1340], board: [34, 986, 460, 1144], worker: [470, 850, 1024, 1330] },
  },
  kadhai: {
    line: 'Gur from cane juice, boiled in an open pan.',
    short: 'Gur from an open pan',
    wide: { zone: [760, 366, 1130, 992], board: [805, 387, 1072, 502], worker: [780, 480, 1165, 903] },
    tall: { zone: [0, 1440, 1024, 1960], board: [524, 1618, 963, 1779], worker: [0, 1500, 515, 2076] },
  },
  soop: {
    line: 'Dal that is cleaned and split, never shined.',
    short: 'Dal with no shine',
    wide: { zone: [1130, 366, 1536, 992], board: [1175, 387, 1444, 502], worker: [1085, 540, 1536, 963] },
    tall: { zone: [0, 1960, 1024, 2636], board: [30, 2106, 482, 2270], worker: [495, 1893, 1024, 2469] },
  },
};

/** A box as percentages of the box around it, for both paintings. */
function place(wide: [Box, Box], tall: [Box, Box]): CSSProperties {
  const side = (name: string, [[l, t, r, b], [L, T, R, B]]: [Box, Box]) => ({
    [`--${name}l`]: `${((l - L) / (R - L)) * 100}%`,
    [`--${name}t`]: `${((t - T) / (B - T)) * 100}%`,
    [`--${name}w`]: `${((r - l) / (R - L)) * 100}%`,
    [`--${name}h`]: `${((b - t) / (B - T)) * 100}%`,
  });
  return { ...side('w', wide), ...side('t', tall) } as CSSProperties;
}

/**
 * One person in the courtyard. Everything around them is one link. Point at it and they start
 * working; look away and they finish the turn and stop. A phone has no pointer, so there the
 * person in the middle of the screen works.
 */
function Worker({ id, near }: { id: Tool; near: boolean }) {
  const { line, short, wide, tall } = signs[id];
  const { sign } = made.find((m) => m.id === id)!;
  const link = useRef<HTMLAnchorElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (!near || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const phone = window.matchMedia('(max-width: 639px)');
    const choose = () => setSrc(`/media/home2/khud/${id}${phone.matches ? '-tall' : ''}.mp4`);
    choose();
    phone.addEventListener('change', choose);
    return () => phone.removeEventListener('change', choose);
  }, [near, id]);

  const start = () => {
    const v = video.current;
    if (!v?.src) return;
    v.loop = true;
    v.play().catch(() => {});
  };
  const finish = () => {
    if (video.current) video.current.loop = false;
  };

  useEffect(() => {
    if (!src || window.matchMedia('(hover: hover)').matches) return;
    const watch = new IntersectionObserver(([e]) => (e?.isIntersecting ? start() : finish()), {
      rootMargin: '-50% 0px -50% 0px',
    });
    if (link.current) watch.observe(link.current);
    return () => watch.disconnect();
  }, [src]);

  return (
    <li>
      <Link
        ref={link}
        href={madeHref(id)}
        className="khud-at khud-zone group"
        style={place([wide.zone, [0, 0, ...WIDE]], [tall.zone, [0, 0, ...TALL]])}
        onPointerEnter={(e) => e.pointerType === 'mouse' && start()}
        onPointerLeave={(e) => e.pointerType === 'mouse' && finish()}
        onFocus={start}
        onBlur={finish}
      >
        <video
          ref={video}
          src={src}
          preload="auto"
          muted
          playsInline
          disablePictureInPicture
          tabIndex={-1}
          aria-hidden="true"
          onPlaying={() => setMoving(true)}
          onEnded={() => setMoving(false)}
          className={`khud-at khud-worker ${moving ? 'opacity-100' : 'opacity-0'}`}
          style={place([wide.worker, wide.zone], [tall.worker, tall.zone])}
        />
        <span
          className="khud-at khud-board"
          style={place([wide.board, wide.zone], [tall.board, tall.zone])}
        >
          <span role="heading" aria-level={3} className="khud-name">
            <span className="underline-offset-4 group-hover:underline group-focus-visible:underline">
              {sign}
            </span>
            <ArrowRight
              className="transition-transform duration-300 ease-brand group-hover:translate-x-1"
              aria-hidden="true"
            />
          </span>
          <span className="khud-line hidden lg:block">{line}</span>
          <span className="khud-line block sm:hidden md:block lg:hidden">{short}</span>
        </span>
      </Link>
    </li>
  );
}

/** A painted village courtyard where the food is made. The words are real text on its blank boards. */
export default function KhudDekho() {
  const yard = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const watch = new IntersectionObserver(
      ([e]) => {
        if (!e?.isIntersecting) return;
        setNear(true);
        watch.disconnect();
      },
      { rootMargin: '200px' },
    );
    if (yard.current) watch.observe(yard.current);
    return () => watch.disconnect();
  }, []);

  return (
    <section aria-labelledby="khud" className="mx-auto max-w-[1296px] sm:px-4 lg:px-6">
      <div
        ref={yard}
        className="khud-yard relative overflow-hidden sm:rounded-[32px] lg:rounded-[40px]"
      >
        <picture>
          <source
            media="(min-width: 640px)"
            srcSet="/media/home2/khud/yard-1024.webp 1024w, /media/home2/khud/yard.webp 1536w"
            sizes="(min-width: 1296px) 1248px, 100vw"
            width={1536}
            height={992}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/khud/yard-tall.webp"
            srcSet="/media/home2/khud/yard-tall-640.webp 640w, /media/home2/khud/yard-tall.webp 1024w"
            sizes="100vw"
            width={1024}
            height={2636}
            alt="A painted village courtyard. A woman grinds atta on a stone chakki, a man turns a wooden ghani, another stirs gur in an open kadhai, and a woman cleans dal in a bamboo soop."
            loading="lazy"
            className="block h-auto w-full"
          />
        </picture>
        <h2 id="khud" className="khud-title">
          <span>Bolna kya,</span> <span>khud dekho!</span>
        </h2>
        <ul>
          {made.map((m) => (
            <Worker key={m.id} id={m.id} near={near} />
          ))}
        </ul>
      </div>
    </section>
  );
}
