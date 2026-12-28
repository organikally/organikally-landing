'use client';

import { useEffect, useRef, useState } from 'react';
import type { Banner } from './data';

type Props = {
  film: NonNullable<Banner['film']>;
  /** This banner is the one on screen and nobody has paused the motion. */
  run: boolean;
  /** Tells the stage whether the film is really playing, so it waits for the end of it. */
  onRunning: (running: boolean) => void;
  /** The film reached its end. Return true to move on, false to play it again. */
  onEnd: () => boolean;
};

/**
 * A silent film over the banner's still picture. The still loads first, as it always did. The film
 * is fetched after the page has loaded, starts on the same picture, and stays away for people who
 * save data, are on a slow line or ask for less motion.
 */
export default function BannerFilm({ film, run, onRunning, onEnd }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    if (!run || src) return;
    const line = (
      navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
    ).connection;
    if (line?.saveData || /2g|3g/.test(line?.effectiveType ?? '')) return;
    const pick = () =>
      setSrc(window.matchMedia('(min-width: 768px)').matches ? film.wide : film.phone);
    if (document.readyState === 'complete') {
      pick();
      return;
    }
    window.addEventListener('load', pick, { once: true });
    return () => window.removeEventListener('load', pick);
  }, [run, src, film]);

  useEffect(() => {
    const v = video.current;
    if (!v || !src) return;
    if (!run) {
      v.pause();
      return;
    }
    v.muted = true;
    v.play().catch(() => onRunning(false));
  }, [run, src, onRunning]);

  if (!src) return null;
  return (
    <video
      ref={video}
      src={src}
      muted
      playsInline
      preload="auto"
      aria-hidden
      tabIndex={-1}
      onPlaying={() => {
        setSeen(true);
        onRunning(true);
      }}
      onPause={() => onRunning(false)}
      onError={() => {
        setSeen(false);
        onRunning(false);
      }}
      onEnded={(e) => {
        const v = e.currentTarget;
        v.currentTime = 0;
        if (!onEnd()) v.play().catch(() => onRunning(false));
      }}
      className={`absolute inset-0 h-full w-full object-cover object-right ${seen ? '' : 'invisible'}`}
    />
  );
}
