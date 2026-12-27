'use client';

import { useRef, useState } from 'react';
import { Play } from 'lucide-react';

type Shot = { kind: 'image'; src: string } | { kind: 'video'; src: string; poster: string };

/**
 * Product pictures. Wide screens show them all at once, one large and the rest beside it;
 * press a small one to bring it forward. Phones swipe. The first picture is the page's
 * largest paint, so it loads at once; the video only loads when it is opened.
 */
export default function Gallery({
  images,
  alt,
  video,
}: {
  images: string[];
  alt: string;
  video?: string | null;
}) {
  const shots: Shot[] = images.map((src) => ({ kind: 'image', src }));
  if (video && images[0]) shots.push({ kind: 'video', src: video, poster: images[0] });
  const [active, setActive] = useState(0);
  const [near, setNear] = useState<string | null>(null);
  const rail = useRef<HTMLUListElement>(null);
  const main = shots[active] ?? shots[0];
  if (!main) return <div className="aspect-square rounded-[24px] bg-market-wheat" />;

  const go = (i: number) => {
    const el = rail.current;
    el?.scrollTo({ left: i * el.clientWidth, behavior: 'smooth' });
  };

  return (
    <div className="min-w-0">
      {/* Wide screens */}
      <div className="hidden grid-cols-[minmax(0,1fr)_minmax(0,152px)] gap-4 lg:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,176px)]">
        <div
          className="relative aspect-square overflow-hidden rounded-[24px] bg-market-wheat"
          onMouseMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setNear(
              `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`,
            );
          }}
          onMouseLeave={() => setNear(null)}
        >
          {main.kind === 'video' ? (
            <video
              key={main.src}
              src={main.src}
              poster={main.poster}
              autoPlay
              muted
              loop
              playsInline
              controls
              className="h-full w-full object-cover"
            />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={main.src}
              alt={alt}
              width={1000}
              height={1000}
              fetchPriority="high"
              className="h-full w-full object-cover transition-transform duration-200 ease-out"
              style={near ? { transform: 'scale(1.8)', transformOrigin: near } : undefined}
            />
          )}
        </div>
        {shots.length > 1 && (
          <div className="flex flex-col gap-4">
            {shots.map((s, i) => (
              <button
                key={s.src}
                type="button"
                onClick={() => setActive(i)}
                aria-label={s.kind === 'video' ? 'Play the product video' : `Show picture ${i + 1}`}
                aria-current={i === active}
                className={`relative min-h-0 w-full overflow-hidden rounded-[20px] transition-shadow ${
                  shots.length > 3 ? 'flex-1' : 'aspect-square'
                } ${i === active ? 'shadow-[0_0_0_3px_#fff,0_0_0_6px_rgb(var(--forest))]' : 'hover:shadow-[0_0_0_3px_#fff]'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={s.kind === 'video' ? s.poster : s.src}
                  alt=""
                  width={176}
                  height={176}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                {s.kind === 'video' && <PlayMark />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Phones and tablets */}
      <div className="relative lg:hidden">
        <ul
          ref={rail}
          tabIndex={0}
          aria-label="Product pictures"
          onScroll={(e) =>
            setActive(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
          }
          className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-[20px]"
        >
          {shots.map((s, i) => (
            <li
              key={s.src}
              className="aspect-square w-full shrink-0 snap-start bg-market-wheat md:aspect-[4/3]"
            >
              {s.kind === 'video' ? (
                i === active ? (
                  <video
                    src={s.src}
                    poster={s.poster}
                    autoPlay
                    muted
                    loop
                    playsInline
                    controls
                    className="h-full w-full object-cover"
                  />
                ) : null
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.src}
                  alt={i === 0 ? alt : `${alt}, picture ${i + 1}`}
                  width={1000}
                  height={1000}
                  loading={i === 0 ? 'eager' : 'lazy'}
                  fetchPriority={i === 0 ? 'high' : 'auto'}
                  className="h-full w-full object-cover"
                />
              )}
            </li>
          ))}
        </ul>
        {shots.length > 1 && (
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 rounded-full bg-ink/45 px-2">
            {shots.map((s, i) => (
              <button
                key={s.src}
                type="button"
                aria-label={`Show picture ${i + 1}`}
                aria-current={i === active}
                onClick={() => go(i)}
                className="flex h-8 items-center px-1.5"
              >
                <span
                  className={`h-2 rounded-full transition-all duration-300 ${i === active ? 'w-8 bg-market-haldi' : 'w-2 bg-white'}`}
                />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PlayMark() {
  return (
    <span className="absolute inset-0 grid place-items-center bg-ink/30">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-white text-forest">
        <Play className="h-5 w-5 translate-x-px fill-current" />
      </span>
    </span>
  );
}
