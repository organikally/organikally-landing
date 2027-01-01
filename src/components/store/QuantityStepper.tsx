'use client';

import { Minus, Plus, Trash2 } from 'lucide-react';

const BUTTON =
  'flex h-10 w-10 items-center justify-center rounded-full text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40';

// Accessible quantity stepper, clamped to [min, max]. The max is advisory (live
// stock / max_qty_per_order); the backend re-clamps at cart + checkout (§5.3/§5.5).
export default function QuantityStepper({
  value,
  onChange,
  min = 1,
  max,
  disabled = false,
  removable = false,
  name,
  className = '',
}: {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number | null;
  disabled?: boolean;
  /** At the lowest number, minus becomes a bin and asks for 0. */
  removable?: boolean;
  /** What is being counted, for screen readers when a page has many of these. */
  name?: string;
  className?: string;
}) {
  const cap = max ?? Infinity;
  const removes = removable && (value <= min || cap < min);
  // A number above the cap (stock fell meanwhile) comes straight down to it.
  const dec = () => onChange(removes ? 0 : Math.max(min, Math.min(cap, value - 1)));
  const inc = () => onChange(Math.min(cap, value + 1));
  const of = name ? ` of ${name}` : '';

  return (
    <div
      className={`inline-flex items-center rounded-full border border-line bg-paper ${className}`}
      role="group"
      aria-label={`Quantity${of}`}
    >
      <button
        type="button"
        onClick={dec}
        disabled={disabled || (!removes && value <= min)}
        aria-label={removes ? `Remove ${name ?? 'item'} from cart` : `Decrease quantity${of}`}
        className={BUTTON}
      >
        {removes ? <Trash2 className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
      </button>
      <span className="tnum min-w-8 text-center text-sm font-semibold text-ink" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={inc}
        disabled={disabled || value >= cap}
        aria-label={`Increase quantity${of}`}
        className={BUTTON}
      >
        <Plus className="h-4 w-4" />
      </button>
    </div>
  );
}
