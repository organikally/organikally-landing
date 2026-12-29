import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { isLinkable } from '@/lib/library';
import { shelf } from '@/lib/library/topics';
import { offSale } from '@/lib/store/packs';

// A coming-soon product has its own page only once that page is released.
const hrefFor = (p: { slug: string; soon?: boolean }) => {
  if (!p.soon) return `/store/${p.slug}/`;
  const preview = `/guides/${p.slug}/`;
  return isLinkable(preview) ? preview : '/topics/';
};

/** The topic's product, with mustard oil or atta alongside: the two we lead with. Off sale, both. */
export default function ProductCallout({ product, title }: { product: string; title: string }) {
  const own = shelf[product];
  const lead = own && !offSale.has(own.slug) ? product : 'atta';
  const picks = [shelf[lead], shelf[lead === 'mustard' ? 'atta' : 'mustard']].filter(
    (p): p is NonNullable<typeof p> => !!p,
  );
  return (
    <aside className="mt-16 rounded-card bg-market-wheat p-6 md:p-8" aria-label={title}>
      <h2 className="text-title">{title}</h2>
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {picks.map((p) => (
          <li key={p.slug}>
            <Link href={hrefFor(p)} className="group flex h-full gap-4 rounded-2xl bg-white p-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={p.image}
                alt={p.name}
                width={96}
                height={96}
                loading="lazy"
                className="h-24 w-24 shrink-0 rounded-xl object-cover"
              />
              <span className="flex flex-col">
                <span className="text-copy font-semibold text-ink underline-offset-4 group-hover:underline">
                  {p.name}
                </span>
                <span className="mt-1 text-note text-ink-muted">{p.line}</span>
                <span className="mt-auto inline-flex items-center gap-2 pt-2 text-copy font-semibold text-forest">
                  {p.soon ? 'Coming soon' : 'Shop'}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}
