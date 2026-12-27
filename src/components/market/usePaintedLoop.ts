'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * A short loop laid over the same spot of a still painting. Point at the host and the person
 * starts working; look away and they finish the turn and stop. A phone has no pointer, so there
 * the person in the middle of the screen works. Nothing is loaded until `near`.
 */
export function usePaintedLoop<Host extends HTMLElement>(
  near: boolean,
  clips: { wide: string; tall: string },
  /** The widest screen that still shows the tall painting. */
  tallUpTo: number,
) {
  const host = useRef<Host>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [moving, setMoving] = useState(false);
  const { wide, tall } = clips;

  useEffect(() => {
    if (!near || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const narrow = window.matchMedia(`(max-width: ${tallUpTo}px)`);
    const choose = () => setSrc(narrow.matches ? tall : wide);
    choose();
    narrow.addEventListener('change', choose);
    return () => narrow.removeEventListener('change', choose);
  }, [near, wide, tall, tallUpTo]);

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
    if (host.current) watch.observe(host.current);
    return () => watch.disconnect();
  }, [src]);

  return {
    moving,
    host: {
      ref: host,
      onPointerEnter: (e: React.PointerEvent) => {
        if (e.pointerType === 'mouse') start();
      },
      onPointerLeave: (e: React.PointerEvent) => {
        if (e.pointerType === 'mouse') finish();
      },
      onFocus: start,
      onBlur: finish,
    },
    video: {
      ref: video,
      src,
      preload: 'auto',
      muted: true,
      playsInline: true,
      disablePictureInPicture: true,
      tabIndex: -1,
      'aria-hidden': true,
      onPlaying: () => setMoving(true),
      onEnded: () => setMoving(false),
    },
  } as const;
}

/** True once the element is close to the screen, and it stays true. */
export function useNear<T extends HTMLElement>() {
  const ref = useRef<T>(null);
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
    if (ref.current) watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return [ref, near] as const;
}
