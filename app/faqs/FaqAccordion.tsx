'use client';

import { useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Questions } from '@/components/read/Prose';
import { FIELD } from '@/components/store/ui/styles';

export type FaqItem = { q: string; a: ReactNode; /** The answer in plain words, for the search. */ text: string };
export type FaqGroup = { id: string; title: string; items: FaqItem[] };

/** Every question, grouped, with a box that narrows them as you type. */
export default function FaqAccordion({ groups }: { groups: FaqGroup[] }) {
  const [find, setFind] = useState('');
  const words = find.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = groups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => {
        const all = `${i.q} ${i.text}`.toLowerCase();
        return words.every((w) => all.includes(w));
      }),
    }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-16">
      <div className="min-w-0 lg:sticky lg:top-40">
        <label htmlFor="find" className="sr-only">
          Find a question
        </label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-forest" aria-hidden="true" />
          <input
            id="find"
            type="search"
            value={find}
            onChange={(e) => setFind(e.target.value)}
            placeholder="Find a question"
            className={`${FIELD} pl-12`}
          />
        </div>
        <nav aria-label="Question groups" className="no-scrollbar -mx-5 mt-4 overflow-x-auto px-5 lg:mx-0 lg:px-0">
          <ul className="flex gap-2 lg:flex-col lg:gap-1">
            {groups.map((g) => (
              <li key={g.id} className="shrink-0">
                <a
                  href={`#${g.id}`}
                  onClick={() => setFind('')}
                  className="flex min-h-12 items-center whitespace-nowrap rounded-full bg-white px-5 text-copy font-semibold text-ink transition-colors hover:bg-market-haldi lg:bg-transparent lg:hover:bg-market-pista"
                >
                  {g.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="min-w-0 space-y-12">
        <p className="sr-only" aria-live="polite">
          {words.length > 0 ? `${shown.reduce((n, g) => n + g.items.length, 0)} questions found` : ''}
        </p>
        {shown.map((g) => (
          <section key={g.id} id={g.id} className="scroll-mt-40">
            <h2 className="mb-6 text-title md:text-[2rem] md:!leading-10">{g.title}</h2>
            <Questions items={g.items} label={g.title} />
          </section>
        ))}
        {shown.length === 0 && (
          <p className="rounded-card bg-market-wheat p-6 text-copy text-ink">
            Nothing here has those words. Try one word, or write to us from the bottom of this page.
          </p>
        )}
      </div>
    </div>
  );
}
