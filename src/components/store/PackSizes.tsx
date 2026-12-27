import Link from 'next/link';
import { rupees } from '@/components/market/money';

export type PackSize = { slug: string; label: string; price: number; inStock: boolean };

/** The same product in its other pack sizes. Each size keeps its own page. */
export default function PackSizes({ sizes, current }: { sizes: PackSize[]; current: string }) {
  if (sizes.length < 2) return null;
  return (
    <div className="mt-6">
      <p id="pack-size" className="text-sm font-semibold text-ink">
        Pack size
      </p>
      <ul aria-labelledby="pack-size" className="mt-2 flex flex-wrap gap-3">
        {sizes.map((s) => {
          const here = s.slug === current;
          return (
            <li key={s.slug}>
              <Link
                href={`/store/${s.slug}/`}
                scroll={false}
                aria-current={here ? 'page' : undefined}
                className={`tnum flex min-h-14 min-w-24 flex-col justify-center rounded-media border px-4 py-2 transition ${
                  here
                    ? 'border-forest bg-cream shadow-[inset_0_0_0_1px_rgb(var(--forest))]'
                    : 'border-line bg-paper hover:border-ink/40'
                }`}
              >
                <span className="font-semibold leading-5 text-ink">{s.label}</span>
                <span className="text-sm leading-5 text-ink-muted">
                  {rupees(s.price)}
                  {!s.inStock && ', sold out'}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
