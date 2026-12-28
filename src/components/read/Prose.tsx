import type { ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { CARD } from '@/components/store/ui/styles';

// The pieces of a long read. Journal articles, guides and recipe notes share them, so they
// all read the same.

export const slugOf = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'part';

export type Stop = { id: string; label: string };

/** Headings that say the same thing get -2, -3, so every link in the contents works. */
export function stopsOf(headings: string[]): Stop[] {
  const seen = new Map<string, number>();
  return headings.map((label) => {
    const base = slugOf(label);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return { id: n > 1 ? `${base}-${n}` : base, label };
  });
}

export const LINK_IN_TEXT =
  'font-semibold text-forest underline decoration-market-haldi decoration-2 underline-offset-4 hover:decoration-forest';

export const H2 = ({ id, children }: { id?: string; children: ReactNode }) => (
  <h2 id={id} className="scroll-mt-40 pt-8 text-[1.75rem] !leading-9 text-ink md:text-[2rem] md:!leading-10">
    {children}
  </h2>
);

export const H3 = ({ children }: { children: ReactNode }) => (
  <h3 className="pt-4 text-title text-ink">{children}</h3>
);

export const P = ({ children }: { children: ReactNode }) => (
  <p className="text-pretty text-[1.125rem] leading-8 text-ink">{children}</p>
);

export function List({ ordered = false, items }: { ordered?: boolean; items: ReactNode[] }) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag
      className={`space-y-3 pl-6 text-[1.125rem] leading-8 text-ink marker:text-forest ${
        ordered ? 'list-decimal marker:font-semibold' : 'list-disc'
      }`}
    >
      {items.map((it, i) => (
        <li key={i} className="pl-1">
          {it}
        </li>
      ))}
    </Tag>
  );
}

export function Table({
  caption,
  head,
  rows,
  fit = false,
}: {
  /** Three or four short columns that must all show on a phone, with no sideways slide. */
  fit?: boolean;
  caption?: string;
  head: ReactNode[];
  rows: ReactNode[][];
}) {
  return (
    <div className="overflow-hidden rounded-card bg-white">
      {caption && <p className="px-6 pb-2 pt-6 text-copy font-semibold text-ink">{caption}</p>}
      <div className="overflow-x-auto pb-2" tabIndex={0} role="region" aria-label={caption ?? 'Table'}>
        <table
          className={`w-full text-left text-ink ${fit ? 'text-note md:text-copy' : 'min-w-[30rem] text-copy'}`}
        >
          <thead>
            <tr>
              {head.map((h, i) => (
                <th
                  key={i}
                  scope="col"
                  className={`bg-market-pista py-3 font-semibold ${fit ? 'px-3 md:px-6' : 'px-6'}`}
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} className="align-top even:bg-market-ground">
                {r.map((c, j) => (
                  <td
                    key={j}
                    className={`py-3 ${fit ? 'px-3 md:px-6' : 'px-6'} ${j === 0 ? 'font-semibold' : ''}`}
                  >
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export const Tip = ({ children }: { children: ReactNode }) => (
  <p className="rounded-card bg-market-wheat p-6 text-[1.125rem] leading-8 text-ink">{children}</p>
);

/** Questions that open one by one. The answers stay in the page for search engines. */
export function Questions({
  items,
  title,
  label = title ?? 'Questions',
  className = '',
}: {
  items: { q: string; a: ReactNode }[];
  title?: string;
  /** Names the group for screen readers when the title stands outside the box. */
  label?: string;
  className?: string;
}) {
  if (items.length === 0) return null;
  return (
    <section className={`${CARD} ${className}`} aria-label={label}>
      {title && <h2 className="scroll-mt-40 text-title">{title}</h2>}
      <div className={`divide-y divide-line ${title ? 'mt-2' : '-my-2'}`}>
        {items.map((f) => (
          <details key={f.q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-copy font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {f.q}
              <Plus
                className="h-5 w-5 shrink-0 text-forest transition-transform duration-300 group-open:rotate-45"
                aria-hidden="true"
              />
            </summary>
            <div className="pb-6 text-copy text-ink">{f.a}</div>
          </details>
        ))}
      </div>
    </section>
  );
}
