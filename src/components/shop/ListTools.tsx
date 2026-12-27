'use client';

import { useCallback } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Check, ChevronDown, X } from 'lucide-react';

// In stock, price and sort for a product list (STORE_CONTRACT §5.2). Every choice lives in
// the address, so the page is rendered by the server and can be shared; the canonical stays
// the plain page (§10). Prices in the address are whole rupees.
const SORTS = [
  { value: 'featured', label: 'Our order' },
  { value: 'price_asc', label: 'Price, low to high' },
  { value: 'price_desc', label: 'Price, high to low' },
  { value: 'newest', label: 'Newest' },
];

const PRICES = [
  { value: '-', label: 'Any price' },
  { value: '-150', label: 'Up to ₹150' },
  { value: '150-300', label: '₹150 to ₹300' },
  { value: '300-', label: '₹300 and up' },
];

const FILTERS = ['availability', 'min_price', 'max_price', 'sort', 'page'];

export default function ListTools({ count }: { count: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  const update = useCallback(
    (patch: Record<string, string | null>) => {
      const next = new URLSearchParams(params.toString());
      for (const [k, v] of Object.entries(patch)) {
        if (v) next.set(k, v);
        else next.delete(k);
      }
      next.delete('page');
      const qs = next.toString();
      router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [params, pathname, router],
  );

  const inStock = params.get('availability') === 'in_stock';
  const price = `${params.get('min_price') ?? ''}-${params.get('max_price') ?? ''}`;
  // An older or shared link can carry a range that is not on the list: show it as it is.
  const prices = PRICES.some((p) => p.value === price)
    ? PRICES
    : [
        ...PRICES,
        {
          value: price,
          label: `₹${params.get('min_price') ?? 0} to ₹${params.get('max_price') ?? 'any'}`,
        },
      ];
  const narrowed = inStock || price !== '-';

  return (
    <div className="flex flex-wrap items-center gap-2 md:gap-4">
      <p aria-live="polite" className="tnum mr-auto w-full text-copy text-ink md:w-auto">
        {count} {count === 1 ? 'product' : 'products'}
      </p>
      <div className="no-scrollbar -mx-4 flex w-screen items-center gap-2 overflow-x-auto px-4 md:mx-0 md:w-auto md:gap-4 md:px-0">
        {narrowed && (
          <button
            type="button"
            onClick={() =>
              update(Object.fromEntries(FILTERS.filter((f) => f !== 'sort').map((f) => [f, null])))
            }
            className="inline-flex h-12 shrink-0 items-center gap-1 rounded-full px-4 text-copy font-medium text-forest hover:bg-market-pista"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Clear
          </button>
        )}
        <button
          type="button"
          role="switch"
          aria-checked={inStock}
          onClick={() => update({ availability: inStock ? null : 'in_stock' })}
          className={`inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-full px-4 text-copy font-medium transition-colors ${
            inStock ? 'bg-forest text-paper' : 'bg-white text-ink hover:bg-market-pista'
          }`}
        >
          <span
            aria-hidden="true"
            className={`flex h-5 w-5 items-center justify-center rounded-md ${inStock ? 'bg-market-haldi text-ink' : 'bg-market-pista'}`}
          >
            {inStock && <Check className="h-4 w-4" strokeWidth={3} />}
          </span>
          In stock
        </button>
        <Pick
          label="Price"
          value={price}
          options={prices}
          onChange={(v) => {
            const [min, max] = v.split('-');
            update({ min_price: min || null, max_price: max || null });
          }}
        />
        <Pick
          label="Sort by"
          value={params.get('sort') ?? 'featured'}
          options={SORTS}
          onChange={(v) => update({ sort: v })}
        />
      </div>
    </div>
  );
}

function Pick({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <span className="relative shrink-0">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-12 cursor-pointer appearance-none rounded-full bg-white pl-4 pr-10 text-copy font-medium text-ink transition-colors hover:bg-market-pista"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2"
        aria-hidden="true"
      />
    </span>
  );
}
