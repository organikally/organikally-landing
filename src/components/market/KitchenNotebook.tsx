'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export type NotebookPage = {
  key: string;
  label: string;
  all: { label: string; href: string };
  cards: { href: string; image: string; title: string; note: string }[];
};

/** Recipes and the journal in one notebook: the chosen tab on the cover runs into its page. */
export default function KitchenNotebook({
  title,
  pages,
}: {
  title: string;
  pages: NotebookPage[];
}) {
  const shown = pages.filter((p) => p.cards.length > 0);
  const [active, setActive] = useState(shown[0]?.key ?? '');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (shown.length === 0) return null;
  const at = Math.max(
    0,
    shown.findIndex((p) => p.key === active),
  );

  const onKey = (e: React.KeyboardEvent) => {
    const step = ['ArrowDown', 'ArrowRight'].includes(e.key)
      ? 1
      : ['ArrowUp', 'ArrowLeft'].includes(e.key)
        ? -1
        : 0;
    const next = (at + step + shown.length) % shown.length;
    if (!step || !shown[next]) return;
    e.preventDefault();
    setActive(shown[next].key);
    tabs.current[next]?.focus();
  };

  return (
    <section
      aria-labelledby="kitchen"
      className="overflow-hidden rounded-[32px] bg-forest lg:flex lg:rounded-[40px]"
    >
      <div className="pt-8 lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:justify-between lg:py-12">
        <h2 id="kitchen" className="px-6 text-title !text-paper lg:px-10">
          {title}
        </h2>
        {/* One marker slides between equal tabs, so its corners never change shape on the way. */}
        <div
          role="tablist"
          aria-label={title}
          style={{ '--n': shown.length, '--at': at } as React.CSSProperties}
          className="relative mx-10 mt-4 grid w-fit auto-cols-fr grid-flow-col lg:mx-0 lg:ml-4 lg:mt-0 lg:w-auto lg:grid-flow-row"
        >
          <span aria-hidden="true" className="note-marker" />
          {shown.map((p, i) => (
            <button
              key={p.key}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`tab-${p.key}`}
              aria-selected={i === at}
              aria-controls={`page-${p.key}`}
              tabIndex={i === at ? 0 : -1}
              onClick={() => setActive(p.key)}
              onKeyDown={onKey}
              className={`relative flex h-16 items-center px-4 text-left font-display text-title transition-colors duration-200 min-[380px]:px-6 lg:h-20 lg:text-[2rem] ${i === at ? 'text-forest' : 'text-paper hover:text-market-haldi'}`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <span aria-hidden="true" className="hidden h-8 lg:block" />
      </div>

      {/* Both pages share one cell, so the notebook keeps its height when the page turns. */}
      <div className="grid min-w-0 flex-1 rounded-t-[32px] bg-white lg:rounded-[40px]">
        {shown.map((p, i) => (
          <div
            key={p.key}
            role="tabpanel"
            id={`page-${p.key}`}
            aria-labelledby={`tab-${p.key}`}
            inert={i !== at}
            className={`col-start-1 row-start-1 min-w-0 py-6 transition-opacity duration-300 lg:py-10 ${i === at ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
          >
            <ul className="no-scrollbar flex snap-x scroll-pl-6 gap-6 overflow-x-auto px-6 lg:scroll-pl-10 lg:gap-8 lg:px-10">
              {p.cards.map((c) => (
                <li key={c.href} className="w-64 shrink-0 snap-start lg:w-[19rem]">
                  <Link href={c.href} className="group block">
                    <span className="block overflow-hidden rounded-[20px]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.image}
                        alt=""
                        width={640}
                        height={640}
                        loading="lazy"
                        className="aspect-square w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.04]"
                      />
                    </span>
                    <span className="mt-4 block text-pretty text-copy font-semibold text-ink underline-offset-4 group-hover:underline lg:text-lead lg:!leading-7">
                      {c.title}
                    </span>
                    <span className="mt-1 block text-note text-ink-muted">{c.note}</span>
                  </Link>
                </li>
              ))}
              <li className="flex w-40 shrink-0 snap-start">
                <Link
                  href={p.all.href}
                  className="flex h-64 w-full flex-col items-center justify-center gap-2 self-start rounded-[20px] bg-market-pista text-center text-copy font-semibold text-forest transition-colors hover:bg-market-wheat lg:h-[19rem]"
                >
                  {p.all.label}
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Link>
              </li>
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
