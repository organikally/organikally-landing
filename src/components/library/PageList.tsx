import Link from 'next/link';
import { pagePath } from '@/lib/library';
import { coverMedia } from '@/lib/library/media';
import { coverFor } from '@/lib/library/meta';
import type { ManifestEntry } from '@/lib/library/types';

export type ReadLink = { href: string; title: string; image: string };

/** Pages as a small picture and a title, two or three to a row. */
export function ReadLinks({ title, links }: { title: string; links: ReadLink[] }) {
  if (links.length === 0) return null;
  return (
    <section className="mt-16">
      <h2 className="text-title md:text-[2rem] md:!leading-10">{title}</h2>
      <ul className="mt-6 grid gap-x-8 gap-y-4 md:grid-cols-2 lg:grid-cols-3">
        {links.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="group flex items-center gap-4">
              <span className="block h-20 w-24 shrink-0 overflow-hidden rounded-2xl bg-market-pista">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={l.image}
                  alt=""
                  width={96}
                  height={80}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-105"
                />
              </span>
              <span className="text-pretty text-copy font-semibold text-ink underline-offset-4 group-hover:underline">
                {l.title}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export const readLink = (p: ManifestEntry): ReadLink => ({
  href: pagePath(p),
  title: p.title,
  image: coverMedia(p.slug)?.small ?? coverFor(p),
});

export default function PageList({ title, pages }: { title: string; pages: ManifestEntry[] }) {
  return <ReadLinks title={title} links={pages.map(readLink)} />;
}
