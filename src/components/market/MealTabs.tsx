'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { StorefrontProduct } from '@/lib/store/types';
import { meals } from './data';
import Tile from './Tile';

/** Start from the dish: pick a meal, see what goes in it. The open tab runs into its shelf. */
export default function MealTabs({ products }: { products: Record<string, StorefrontProduct> }) {
  const shown = meals
    .map((m) => ({ ...m, items: m.slugs.flatMap((s) => products[s] ?? []) }))
    .filter((m) => m.items.length > 0);
  const [active, setActive] = useState(shown[0]?.key ?? '');
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const at = Math.max(
    0,
    shown.findIndex((m) => m.key === active),
  );
  const meal = shown[at];
  if (!meal) return null;

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    const next = shown[(at + step + shown.length) % shown.length];
    if (!step || !next) return;
    e.preventDefault();
    setActive(next.key);
    tabs.current[(at + step + shown.length) % shown.length]?.focus();
  };

  return (
    <section
      aria-labelledby="meals-title"
      className="overflow-hidden rounded-[32px] bg-market-rajma lg:rounded-[40px]"
    >
      <div className="flex flex-col gap-4 pt-8 lg:flex-row lg:items-center lg:pl-12">
        <h2
          id="meals-title"
          className="shrink-0 px-6 text-title !text-paper lg:w-48 lg:px-0 lg:text-right"
        >
          What are you cooking?
        </h2>
        <div
          role="tablist"
          aria-label="Meals"
          className="no-scrollbar flex flex-1 overflow-x-auto px-10 lg:justify-around"
        >
          {shown.map((m, i) => {
            const on = m.key === meal.key;
            return (
              <button
                key={m.key}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`meal-${m.key}`}
                aria-selected={on}
                aria-controls="meal-shelf"
                tabIndex={on ? 0 : -1}
                onClick={() => setActive(m.key)}
                onKeyDown={onKey}
                className={`meal-tab relative flex w-28 shrink-0 flex-col items-center px-2 pb-4 pt-2 md:w-32 ${on ? 'meal-tab-on text-ink' : 'text-paper'}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.image}
                  alt=""
                  width={240}
                  height={240}
                  className={`h-20 w-20 rounded-full object-cover transition-transform duration-300 ease-brand md:h-24 md:w-24 ${on ? '' : 'scale-90'}`}
                />
                <span className="mt-2 text-copy font-semibold">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      <div
        id="meal-shelf"
        role="tabpanel"
        aria-labelledby={`meal-${meal.key}`}
        className="flex gap-6 rounded-t-[32px] bg-market-haldi p-6 lg:rounded-t-[40px] lg:p-8"
      >
        <ul
          key={meal.key}
          className="panel-drop no-scrollbar -mr-6 flex flex-1 snap-x gap-4 overflow-x-auto pr-6 md:mr-0 md:gap-6 md:pr-0 lg:grid lg:grid-cols-4 lg:overflow-visible"
        >
          {meal.items.map((p) => (
            <li
              key={p.id}
              className="w-52 shrink-0 snap-start md:w-60 lg:w-auto lg:[&:nth-child(n+5)]:hidden"
            >
              <Tile product={p} />
            </li>
          ))}
        </ul>
        <Link
          href={meal.href}
          className="hidden w-36 shrink-0 flex-col items-center justify-center gap-2 rounded-[20px] bg-ink/10 text-center text-copy font-semibold text-ink transition-colors hover:bg-ink/20 md:flex"
        >
          See more
          <ArrowRight className="h-5 w-5" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
