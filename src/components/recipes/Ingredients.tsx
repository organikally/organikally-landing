import { Check } from 'lucide-react';
import { drawingFor, readIngredient } from '@/lib/recipes/ingredients';

type Group = { heading?: string | null; items: string[] };

/** Everything that goes in, drawn. Tap one to tick it off while you gather things. */
export default function Ingredients({ groups, servings }: { groups: Group[]; servings: number }) {
  return (
    <section
      aria-labelledby="ingredients"
      className="rounded-card bg-market-wheat p-5 md:p-10 lg:rounded-[40px] lg:p-12"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 id="ingredients" className="text-head">
          What goes in
        </h2>
        <p className="tnum text-copy text-ink">For {servings}. Tap to tick off.</p>
      </div>
      {groups.map((g, gi) => (
        <div key={gi} className="mt-8">
          {g.heading && <h3 className="mb-4 text-title">{g.heading}</h3>}
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-6">
            {g.items.map((line) => {
              const i = readIngredient(line);
              const drawing = drawingFor(i.name);
              return (
                <li key={line}>
                  <label className="relative flex h-full cursor-pointer flex-col items-center rounded-[20px] bg-white p-3 text-center transition has-[:checked]:bg-white/50 has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-yellow md:p-4">
                    <input type="checkbox" className="peer sr-only" aria-label={line} />
                    <span className="absolute right-3 top-3 hidden h-6 w-6 items-center justify-center rounded-full bg-forest text-paper peer-checked:flex">
                      <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span
                      aria-hidden="true"
                      className="flex h-16 items-center justify-center transition peer-checked:opacity-40 md:h-24"
                    >
                      {drawing && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={drawing}
                          alt=""
                          width={224}
                          height={224}
                          loading="lazy"
                          className="h-full w-auto"
                        />
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className="mt-2 block transition peer-checked:opacity-50 md:mt-3"
                    >
                      {i.amount && (
                        <span className="tnum block text-lead font-semibold !leading-7 text-ink">
                          {i.amount}
                        </span>
                      )}
                      <span
                        className={`block text-copy text-ink ${i.amount ? '' : 'font-semibold'}`}
                      >
                        {i.name}
                      </span>
                      {i.note && (
                        <span className="mt-1 block text-note text-ink-muted">{i.note}</span>
                      )}
                      {i.ours && (
                        <span className="mt-1 block text-note font-semibold text-forest">
                          In our shop
                        </span>
                      )}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
