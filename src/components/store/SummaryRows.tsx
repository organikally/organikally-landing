import type { ReactNode } from 'react';

/** One line of an order summary: what it is on the left, the amount on the right. */
export function SummaryRow({
  label,
  children,
  saving = false,
}: {
  label: ReactNode;
  children: ReactNode;
  saving?: boolean;
}) {
  return (
    <div className={`flex justify-between gap-4 text-copy ${saving ? 'font-semibold text-forest' : 'text-ink'}`}>
      <span>{label}</span>
      <span className="tnum shrink-0">{children}</span>
    </div>
  );
}
