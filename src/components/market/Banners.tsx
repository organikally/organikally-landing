'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Pause, Play } from 'lucide-react';
import BannerFilm from './BannerFilm';
import { banners } from './data';

const EVERY = 6000;

/**
 * The banner stage. It slides by itself until someone touches it or presses pause. A banner with a
 * film stays until the film ends.
 */
export default function Banners() {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  /** Slides change by themselves. Touching the stage or picking a slide stops this. */
  const [playing, setPlaying] = useState(false);
  /** Anything may move at all. Only the pause button and reduced motion stop this. */
  const [moving, setMoving] = useState(false);
  const [resting, setResting] = useState(false);
  const [filming, setFilming] = useState(false);

  useEffect(() => {
    const motion = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setPlaying(motion);
    setMoving(motion);
  }, []);

  const go = useCallback((i: number, smooth = true) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
  }, []);

  useEffect(() => {
    if (!playing || !moving || resting || (banners[index]?.film && filming)) return;
    const id = window.setInterval(() => {
      if (!document.hidden) go((index + 1) % banners.length);
    }, EVERY);
    return () => window.clearInterval(id);
  }, [playing, moving, resting, filming, index, go]);

  const filmEnded = () => {
    if (!playing || resting) return false;
    go((index + 1) % banners.length);
    return true;
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Shop highlights"
      className="relative overflow-hidden rounded-[24px] lg:rounded-[32px]"
      onPointerEnter={(e) => e.pointerType === 'mouse' && setResting(true)}
      onPointerLeave={() => setResting(false)}
      onFocus={() => setResting(true)}
      onBlur={() => setResting(false)}
    >
      <div
        ref={track}
        onScroll={(e) =>
          setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))
        }
        onTouchStart={() => setPlaying(false)}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
      >
        {banners.map((b, i) => {
          const Title = i === 0 ? 'h1' : 'h2';
          return (
            <div
              key={b.key}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${banners.length}`}
              inert={i !== index}
              className="relative flex w-full shrink-0 snap-start flex-col md:block"
              style={{ backgroundColor: b.ground }}
            >
              <div className="relative z-10 px-6 pb-4 pt-6 md:absolute md:inset-y-0 md:left-0 md:flex md:w-[38%] md:flex-col md:justify-center md:pl-12 md:pr-0 lg:pl-16">
                <Title className="text-head">{b.title}</Title>
                <p className="mt-2 max-w-80 text-copy text-ink md:mt-4 lg:text-lead">{b.body}</p>
                <Link
                  href={b.cta.href}
                  className="mt-4 inline-flex h-12 w-max items-center rounded-full bg-forest px-6 text-copy font-semibold text-paper transition hover:bg-forest-deep active:scale-[0.98] md:mt-6 lg:h-14 lg:px-8"
                >
                  {b.cta.label}
                </Link>
              </div>
              <div className="relative aspect-[4/3] w-full flex-1 md:aspect-[5/2]">
                <picture>
                  {b.film && <source media="(max-width: 767px)" srcSet={b.film.phoneStill} />}
                  <img
                    src={b.image}
                    alt={b.alt}
                    width={b.width}
                    height={b.height}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    fetchPriority={i === 0 ? 'high' : 'auto'}
                    className="absolute inset-0 h-full w-full object-cover object-right"
                  />
                </picture>
                {b.film && (
                  <BannerFilm
                    film={b.film}
                    run={moving && i === index}
                    onRunning={setFilming}
                    onEnd={filmEnded}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-full bg-ink/45 px-2 md:bottom-4">
        {banners.map((b, i) => (
          <button
            key={b.key}
            type="button"
            aria-label={`Show banner ${i + 1}: ${b.title}`}
            aria-current={i === index}
            onClick={() => {
              setPlaying(false);
              go(i);
            }}
            className="flex h-8 items-center px-1.5"
          >
            <span
              className={`h-2 rounded-full transition-all duration-300 ${i === index ? 'w-10 bg-market-haldi' : 'w-2 bg-white'}`}
            />
          </button>
        ))}
        <button
          type="button"
          aria-label={moving ? 'Pause the banners' : 'Play the banners'}
          onClick={() => {
            setMoving(!moving);
            setPlaying(!moving);
          }}
          className="flex h-8 w-8 items-center justify-center text-white"
        >
          {moving ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current" />
          )}
        </button>
      </div>
    </section>
  );
}
