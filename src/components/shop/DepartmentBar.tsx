'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

export type BarItem = { id: string; label: string; art: string; href: string };

/**
 * The departments, always in reach under the header. On the shop page each one jumps to its
 * shelf and lights up as that shelf passes; elsewhere each one opens its own page.
 */
export default function DepartmentBar({
  items,
  jump = false,
  active,
  underHero = true,
}: {
  items: BarItem[];
  jump?: boolean;
  /** The department this page is about, or 'all' for the full list. */
  active?: string;
  /** Hangs from the picture above it; on its own it is rounded all the way. */
  underHero?: boolean;
}) {
  const [passing, setPassing] = useState<string | null>(null);
  const rail = useRef<HTMLUListElement>(null);
  const on = jump ? passing : active;

  useEffect(() => {
    if (!jump) return;
    const shelves = items.flatMap((i) => document.getElementById(i.id) ?? []);
    const read = () => {
      const line = window.innerHeight * 0.4;
      const past = shelves.filter((s) => s.getBoundingClientRect().top <= line);
      // Two shelves can share a row on wide screens: the first of that row wins.
      const last = past.at(-1);
      const row = last && past.find((s) => Math.abs(s.offsetTop - last.offsetTop) < 8);
      setPassing(row?.id ?? null);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, [jump, items]);

  // Keep the lit department inside the strip on small screens.
  useEffect(() => {
    const strip = rail.current;
    const lit = strip?.querySelector<HTMLElement>('[data-on]');
    strip?.scrollTo({ left: lit ? lit.offsetLeft - 16 : 0, behavior: 'smooth' });
  }, [on]);

  return (
    <nav aria-label="Departments" className="sticky top-16 z-30 -mx-4 lg:top-20 lg:mx-0">
      <div
        className={`bg-white/95 shadow-[0_12px_24px_-20px_rgba(28,25,18,0.6)] ${underHero ? 'lg:rounded-b-[24px]' : 'lg:rounded-[24px]'}`}
      >
        <ul
          ref={rail}
          className="no-scrollbar relative flex gap-1 overflow-x-auto px-4 py-2 lg:justify-between lg:px-4"
        >
          {!jump && (
            <li className="shrink-0">
              <Chip href="/store/" label="Everything" lit={on === 'all'} />
            </li>
          )}
          {items.map((i) => (
            <li key={i.id} className="shrink-0">
              <Chip
                href={jump ? `#${i.id}` : i.href}
                label={i.label}
                art={i.art}
                lit={on === i.id}
              />
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}

function Chip({
  href,
  label,
  art,
  lit,
}: {
  href: string;
  label: string;
  art?: string;
  lit: boolean;
}) {
  return (
    <Link
      href={href}
      data-on={lit || undefined}
      aria-current={lit ? 'true' : undefined}
      className={`flex h-12 items-center gap-2 whitespace-nowrap rounded-full pr-4 text-copy font-medium transition-colors lg:gap-1 lg:pr-3 ${
        art ? 'pl-2 lg:pl-1' : 'pl-4 lg:pl-3'
      } ${lit ? 'bg-market-haldi text-ink' : 'text-ink hover:bg-market-pista'}`}
    >
      {art && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={art} alt="" width={40} height={40} className="h-9 w-10 object-contain" />
      )}
      {label}
    </Link>
  );
}
