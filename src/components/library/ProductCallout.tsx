import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { isLinkable } from '@/lib/library';
import { shelf } from '@/lib/library/topics';

// A coming-soon product has its own page only once that page is released.
const hrefFor = (p: { slug: string; soon?: boolean }) => {
  if (!p.soon) return `/store/${p.slug}/`;
  const preview = `/guides/${p.slug}/`;
  return isLinkable(preview) ? preview : '/topics/';
};

/** The topic's product, with mustard oil or atta alongside: the two we lead with. */
export default function ProductCallout({ product, title }: { product: string; title: string }) {
  const second = product === 'mustard' ? 'atta' : 'mustard';
  const picks = [shelf[product], shelf[second]].filter((p): p is NonNullable<typeof p> => !!p);
  return (
    <aside className="mt-16 rounded-card bg-surface p-6 md:p-8" aria-label={title}>
      <h2 className="text-2xl font-semibold text-ink">{title}</h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {picks.map((p) => (
          <li key={p.slug}>
            <Link
              href={hrefFor(p)}
              className="group flex h-full gap-4 rounded-media bg-paper p-4"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.image}
                alt={p.name}
                width={96}
                height={96}
                loading="lazy"
                className="h-24 w-24 shrink-0 rounded-chip object-cover"
              />
              <span className="flex flex-col">
                <span className="font-semibold text-ink group-hover:text-yellow-ink">{p.name}</span>
                <span className="mt-1 text-sm leading-relaxed text-ink-muted">{p.line}</span>
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-semibold text-forest">
                  {p.soon ? 'Coming soon' : 'Shop'} <ArrowRight className="h-4 w-4" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
