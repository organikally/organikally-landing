// The brand name as artwork, spelled with one L. `light` is for dark grounds.
export default function Wordmark({ light = false, className = '' }: { light?: boolean; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={light ? '/brand/organikaly-wordmark-light.webp' : '/brand/organikaly-wordmark.webp'}
      alt="Organikaly"
      width={771}
      height={200}
      className={className}
    />
  );
}
