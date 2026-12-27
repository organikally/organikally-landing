/** A small kitchen clock with the cooking time filled in: a quarter for 15 minutes, all of it for an hour or more. */
export default function Dial({
  minutes,
  className = 'h-6 w-6',
}: {
  minutes: number;
  className?: string;
}) {
  const part = Math.min(1, minutes / 60);
  const angle = part * 2 * Math.PI;
  const x = 12 + 8 * Math.sin(angle);
  const y = 12 - 8 * Math.cos(angle);
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={`shrink-0 ${className}`}>
      <circle cx="12" cy="12" r="11" className="fill-forest" />
      <circle cx="12" cy="12" r="8.5" fill="#fff" />
      {part >= 1 ? (
        <circle cx="12" cy="12" r="8" className="fill-yellow" />
      ) : (
        <path
          d={`M12 12 V4 A8 8 0 ${part > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)} Z`}
          className="fill-yellow"
        />
      )}
      <path d="M12 12 V5.5" stroke="#1F4A2E" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="12" cy="12" r="1.6" className="fill-forest" />
    </svg>
  );
}
