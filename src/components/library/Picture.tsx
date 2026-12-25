import type { Figure } from '@/lib/library/media';

/** Pre-sized WebP, so no runtime image optimisation; loaded only when scrolled near. */
export default function Picture({ figure, className = '' }: { figure: Figure; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={figure.src}
      alt={figure.alt}
      width={figure.width}
      height={figure.height}
      loading="lazy"
      decoding="async"
      className={`h-auto w-full rounded-media ${className}`}
    />
  );
}
