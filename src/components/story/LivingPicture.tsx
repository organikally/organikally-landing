'use client';

import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';

/** A painting that moves while it is on the screen. It can be paused, and stays still for anyone who asked for less motion. */
export default function LivingPicture({
  name,
  width,
  height,
  alt,
}: {
  name: string;
  width: number;
  height: number;
  alt: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [paused, setPaused] = useState(false);
  const [moving, setMoving] = useState(false);

  useEffect(() => {
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setSrc(`/media/process/${name}.mp4`);
  }, [name]);

  useEffect(() => {
    const v = video.current;
    if (!v || !src) return;
    if (paused) {
      v.pause();
      return;
    }
    const watch = new IntersectionObserver(([e]) => {
      if (e?.isIntersecting) v.play().catch(() => {});
      else v.pause();
    });
    watch.observe(v);
    return () => watch.disconnect();
  }, [src, paused]);

  return (
    <div className="relative h-full w-full overflow-hidden" style={{ aspectRatio: `${width} / ${height}` }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/media/process/${name}.webp`}
        alt={alt}
        width={width}
        height={height}
        fetchPriority="high"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <video
        ref={video}
        src={src}
        muted
        loop
        playsInline
        disablePictureInPicture
        tabIndex={-1}
        aria-hidden="true"
        onPlaying={() => setMoving(true)}
        className={`absolute inset-0 h-full w-full object-cover ${moving ? 'opacity-100' : 'opacity-0'}`}
      />
      {src && (
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? 'Play the picture' : 'Pause the picture'}
          className="absolute bottom-3 right-3 flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-ink transition hover:bg-white"
        >
          {paused ? <Play className="h-5 w-5" aria-hidden="true" /> : <Pause className="h-5 w-5" aria-hidden="true" />}
        </button>
      )}
    </div>
  );
}
