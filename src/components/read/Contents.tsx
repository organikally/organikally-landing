'use client';

import { useEffect, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { Stop } from './Prose';

/** What is on this page. Beside the text on a computer, one closed line on a phone. */
export default function Contents({ stops }: { stops: Stop[] }) {
  const [at, setAt] = useState<string | null>(null);

  useEffect(() => {
    const heads = stops.flatMap((s) => document.getElementById(s.id) ?? []);
    const read = () => {
      const past = heads.filter((h) => h.getBoundingClientRect().top <= 200);
      setAt(past.at(-1)?.id ?? null);
    };
    read();
    window.addEventListener('scroll', read, { passive: true });
    return () => window.removeEventListener('scroll', read);
  }, [stops]);

  if (stops.length < 3) return null;
  const links = stops.map((s) => (
    <li key={s.id}>
      <a
        href={`#${s.id}`}
        aria-current={at === s.id ? 'true' : undefined}
        className={`block rounded-xl px-4 py-2 text-copy !leading-5 transition-colors ${
          at === s.id ? 'bg-market-haldi font-semibold text-ink' : 'text-ink hover:bg-market-pista'
        }`}
      >
        {s.label}
      </a>
    </li>
  ));

  return (
    <>
      <details className="group rounded-card bg-white lg:hidden">
        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-6 text-copy font-semibold text-ink [&::-webkit-details-marker]:hidden">
          On this page
          <ChevronDown
            className="h-5 w-5 text-forest transition-transform duration-300 group-open:rotate-180"
            aria-hidden="true"
          />
        </summary>
        <ul className="px-2 pb-4">{links}</ul>
      </details>
      <nav aria-label="On this page" className="hidden lg:block">
        <p className="px-4 text-copy font-semibold text-ink">On this page</p>
        <ul className="no-scrollbar mt-3 max-h-[calc(100dvh-14rem)] space-y-1 overflow-y-auto">{links}</ul>
      </nav>
    </>
  );
}
