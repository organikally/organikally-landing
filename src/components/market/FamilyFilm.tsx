'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import AiLine from '@/components/ui/AiLine';
import { useNear } from './usePaintedLoop';

const FILES = '/media/home2/film/sabki-farmaish';

/**
 * The family ad. It plays once without sound while it is on screen; its words are in the picture.
 * Turning the sound on starts it again from the beginning. Nothing is fetched until the section is
 * close, and people who save data, are on a slow line or ask for less motion get the still picture
 * and a play button. The family is made up and looks real, so the line under it says so.
 */
export default function FamilyFilm() {
  const [frame, near] = useNear<HTMLDivElement>();
  const video = useRef<HTMLVideoElement>(null);
  /** The person pressed pause, so scrolling back must not start it again. */
  const held = useRef(false);
  const [seen, setSeen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [ended, setEnded] = useState(false);
  const [sound, setSound] = useState(false);

  const play = () => {
    const v = video.current;
    if (!v) return;
    if (!v.src) {
      v.src = `${FILES}-${window.matchMedia('(min-width: 768px)').matches ? 'wide' : 'phone'}-v2.mp4`;
    }
    v.play().catch(() => setPlaying(false));
  };

  useEffect(() => {
    const v = video.current;
    if (!near || !v) return;
    const line = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    const byItself =
      !line?.saveData &&
      !/2g|3g/.test(line?.effectiveType ?? '') &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const watch = new IntersectionObserver(
      (moves) => {
        // A quick scroll reports several moves at once; only the last one is where the film is now.
        if (!moves.at(-1)?.isIntersecting) v.pause();
        else if (!held.current && !v.ended && (byItself || v.src)) play();
      },
      { threshold: 0.5 },
    );
    watch.observe(v);
    return () => watch.disconnect();
  }, [near]);

  const toggle = () => {
    held.current = playing;
    if (playing) {
      video.current?.pause();
      return;
    }
    // The first press on a still picture is a choice to watch, so it comes with sound.
    if (!seen && video.current) {
      video.current.muted = false;
      setSound(true);
    }
    play();
  };

  const toggleSound = () => {
    const v = video.current;
    if (!v) return;
    v.muted = sound;
    setSound(!sound);
    if (sound) return;
    v.currentTime = 0;
    held.current = false;
    play();
  };

  const button =
    'flex h-11 items-center justify-center gap-2 rounded-full text-copy font-semibold text-white';
  return (
    <section aria-labelledby="family-film">
      <h2 id="family-film" lang="hi-Latn" className="text-title lg:text-head">
        Ek ghar, sabki farmaish.
      </h2>
      <p id="family-film-story" className="sr-only">
        A short family film. Dadi wants hot rotis, papa a mustard oil tadka, bhaiya beetroot chips
        and didi mint makhana. Then the family sits Ma down and serves her.
      </p>
      <div
        ref={frame}
        className="relative mt-6 aspect-video overflow-hidden rounded-[24px] bg-market-maida lg:mt-10 lg:rounded-[32px]"
      >
        <picture>
          <source media="(max-width: 767px)" srcSet={`${FILES}-phone-v1.webp`} />
          <img
            src={`${FILES}-wide-v1.webp`}
            alt="A daughter pulls her laughing mother into a chair while the father hands her a full thali"
            width={1280}
            height={720}
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
        </picture>
        <video
          ref={video}
          muted
          playsInline
          preload="none"
          aria-describedby="family-film-story"
          onPlaying={() => {
            setSeen(true);
            setPlaying(true);
            setEnded(false);
          }}
          onPause={() => setPlaying(false)}
          onEnded={() => setEnded(true)}
          onError={() => setSeen(false)}
          className={`absolute inset-0 h-full w-full object-cover ${seen ? '' : 'invisible'}`}
        />
        {!seen && (
          <button
            type="button"
            onClick={toggle}
            aria-label="Play the film with sound"
            className="absolute left-1/2 top-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-paper text-forest transition hover:bg-market-haldi active:scale-95 lg:h-20 lg:w-20"
          >
            <Play className="ml-1 h-7 w-7 fill-current" aria-hidden="true" />
          </button>
        )}
        {seen && (
          <div className="absolute right-2 top-2 flex rounded-full bg-ink/55 px-1 md:bottom-4 md:right-4 md:top-auto">
            <button type="button" onClick={toggleSound} className={`${button} px-3`}>
              {sound ? (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-5 w-5" aria-hidden="true" />
              )}
              <span className="max-md:sr-only">{sound ? 'Sound off' : 'Sound on'}</span>
            </button>
            <button
              type="button"
              onClick={toggle}
              aria-label={
                ended ? 'Play the film again' : playing ? 'Pause the film' : 'Play the film'
              }
              className={`${button} w-11`}
            >
              {ended ? (
                <RotateCcw className="h-5 w-5" aria-hidden="true" />
              ) : playing ? (
                <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
              ) : (
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              )}
            </button>
          </div>
        )}
      </div>
      <AiLine text="Video and sound created using AI" />
    </section>
  );
}
