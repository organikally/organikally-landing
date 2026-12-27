/** The Club's mark: the goraiya's face in a gold ring. Decorative, since the words beside it name the Club. */
export default function ClubSeal({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/media/home2/club/seal.webp"
      alt=""
      width={192}
      height={192}
      className={`shrink-0 rounded-full ${className}`}
    />
  );
}
