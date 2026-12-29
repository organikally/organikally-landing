'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Pause, Play } from 'lucide-react';
import AiLine from '@/components/ui/AiLine';
import BannerFilm from './BannerFilm';
import { isAiFilm, type Banner } from '@/lib/store/content';
import { ours } from './data';

const EVERY = 6000;

/**
 * The banner stage. It slides by itself until someone touches it or presses pause. A banner with a
 * film stays until the film ends.
 */
export default function Banners({ banners }: { banners: Banner[] }) {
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

  const hasFilm = (b: Banner | undefined) => Boolean(b?.film_url && b.phone_film_url);

  useEffect(() => {
    if (banners.length < 2) return;
    if (!playing || !moving || resting || (hasFilm(banners[index]) && filming)) return;
    const id = window.setInterval(() => {
      if (!document.hidden) go((index + 1) % banners.length);
    }, EVERY);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, moving, resting, filming, index, go, banners]);

  const filmEnded = () => {
    if (!playing || resting) return false;
    if (banners.length < 2) return false;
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
          const still = ours(b.image_url);
          const phoneStill = b.phone_image_url ? ours(b.phone_image_url) : null;
          const film = hasFilm(b)
            ? { wide: ours(b.film_url), phone: ours(b.phone_film_url), phoneStill: phoneStill ?? still }
            : null;
          return (
            <div
              key={b.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} of ${banners.length}`}
              inert={i !== index}
              className="relative flex w-full shrink-0 snap-start flex-col md:block"
              style={{ backgroundColor: b.ground }}
            >
              <div className="relative z-10 px-6 pb-4 pt-6 md:absolute md:inset-y-0 md:left-0 md:flex md:w-[38%] md:flex-col md:justify-center md:py-3 md:pl-12 md:pr-0 lg:pb-4 lg:pl-16 lg:pt-6">
                <Title className="text-head">{b.title}</Title>
                {b.body && (
                  <p className="mt-2 max-w-80 text-copy text-ink lg:mt-4 lg:text-lead">{b.body}</p>
                )}
                {b.cta_label && (
                  <Link
                    href={b.cta_href}
                    className="mt-4 inline-flex h-12 w-max shrink-0 items-center rounded-full bg-forest px-6 text-copy font-semibold text-paper transition hover:bg-forest-deep active:scale-[0.98] lg:mt-6 lg:h-14 lg:px-8"
                  >
                    {b.cta_label}
                  </Link>
                )}
                {/* The still is the film's first picture, so the line stays when the film does not play. */}
                {film && isAiFilm(b.film_url) && <AiLine className="mt-2 lg:mt-3" />}
              </div>
              <div className="relative aspect-[4/3] w-full flex-1 md:aspect-[5/2]">
                <picture>
                  {phoneStill && <source media="(max-width: 767px)" srcSet={phoneStill} />}
                  <img
                    src={still}
                    alt={b.alt}
                    width={1920}
                    height={768}
                    loading={i === 0 ? 'eager' : 'lazy'}
                    fetchPriority={i === 0 ? 'high' : 'auto'}
                    className="absolute inset-0 h-full w-full object-cover object-right"
                  />
                </picture>
                {film && (
                  <BannerFilm
                    film={film}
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
      {banners.length > 1 && (
      <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center rounded-full bg-ink/45 px-2 md:bottom-4">
        {banners.map((b, i) => (
          <button
            key={b.id}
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
      )}
    </section>
  );
}
