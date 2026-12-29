/**
 * The line for pictures that look real but were made by a computer and help people choose what to
 * buy. India's advertising council (ASCI) asks for it. Kept very small on purpose, but it must stay
 * readable: plain dark letters, never faded.
 */
export default function AiLine({
  text = 'Visuals created using AI',
  className = 'mt-2',
}: {
  text?: string;
  className?: string;
}) {
  return <p className={`text-[0.625rem] leading-3 text-ink ${className}`}>{text}</p>;
}
