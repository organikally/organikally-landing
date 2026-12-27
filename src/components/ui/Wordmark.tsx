// The brand name as artwork, spelled with two Ls. `light` is for dark grounds.
export default function Wordmark({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={light ? '/brand/organikally-wordmark-light.webp' : '/brand/organikally-wordmark.webp'}
      alt="Organikally"
      width={805}
      height={200}
      className={className}
    />
  );
}
