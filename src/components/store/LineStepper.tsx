'use client';

import { mostAllowed } from '@/lib/store/guest-cart';
import type { CartLineDisplay } from '@/lib/store/cart-context';
import QuantityStepper from './QuantityStepper';

/**
 * Plus and minus for a line already in the cart. With `removable`, minus on the last one takes
 * it out; without it (where the row has its own bin button) a sold out line cannot be changed.
 */
export default function LineStepper({
  line,
  onChange,
  removable = false,
  className,
}: {
  line: CartLineDisplay;
  onChange: (qty: number) => void;
  removable?: boolean;
  className?: string;
}) {
  return (
    <QuantityStepper
      value={line.qty}
      onChange={onChange}
      max={line.in_stock ? mostAllowed(line) : 0}
      disabled={!line.in_stock && !removable}
      removable={removable}
      name={line.name}
      className={className}
    />
  );
}
