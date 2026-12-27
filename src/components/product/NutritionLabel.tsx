import Link from 'next/link';
import { nutritionPath, type Nutrition } from '@/lib/nutrition';

/** The nutrition table, drawn like the panel on the back of a pack. */
export default function NutritionLabel({ slug, facts }: { slug: string; facts: Nutrition }) {
  return (
    <section
      aria-labelledby="nutrition"
      className="rounded-[20px] border-[3px] border-ink bg-white p-6"
    >
      <h2 id="nutrition" className="text-title">
        Nutrition
      </h2>
      <p className="border-b-8 border-ink pb-2 text-copy text-ink">Per {facts.per}, approximate</p>
      <dl className="tnum text-copy text-ink">
        {facts.rows.map((r) => (
          <div
            key={r.label}
            className={`flex justify-between gap-4 border-b border-ink/20 py-1.5 ${r.sub ? 'pl-4' : 'font-semibold'}`}
          >
            <dt>{r.label}</dt>
            <dd className="shrink-0 font-normal">{r.value}</dd>
          </div>
        ))}
      </dl>
      {facts.ingredients && (
        <p className="mt-4 text-note text-ink">Ingredients: {facts.ingredients}</p>
      )}
      {facts.allergen && <p className="mt-1 text-note text-ink">{facts.allergen}</p>}
      <Link
        href={nutritionPath(slug)}
        className="mt-2 inline-flex min-h-10 items-center text-copy font-semibold text-forest underline underline-offset-4"
      >
        Open as its own page
      </Link>
    </section>
  );
}
