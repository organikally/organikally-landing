import Link from 'next/link';
import { nutritionPath, type Nutrition } from '@/lib/nutrition';

/** The nutrition figures written out, so they can be read, searched and enlarged. */
export default function NutritionTable({ slug, facts }: { slug: string; facts: Nutrition }) {
  return (
    <section
      id="nutrition"
      aria-labelledby="nutrition-title"
      className="scroll-mt-32 rounded-card border border-line bg-surface p-6 lg:p-8"
    >
      <h2 id="nutrition-title" className="t-subtitle font-semibold text-ink">
        Nutrition
      </h2>
      <p className="mt-1 text-sm text-ink-muted">Per {facts.per}, approximate</p>
      <dl className="tnum mt-4 border-t border-ink/25">
        {facts.rows.map((r) => (
          <div
            key={r.label}
            className={`flex justify-between gap-4 border-b border-ink/10 py-2 leading-6 ${r.sub ? 'pl-4 text-ink-muted' : 'text-ink'}`}
          >
            <dt className={r.sub ? '' : 'font-medium'}>{r.label}</dt>
            <dd className="shrink-0">{r.value}</dd>
          </div>
        ))}
      </dl>
      {facts.ingredients && (
        <p className="mt-4 text-sm text-ink-muted">Ingredients: {facts.ingredients}</p>
      )}
      {facts.allergen && <p className="mt-1 text-sm font-semibold text-ink">{facts.allergen}</p>}
      <Link
        href={nutritionPath(slug)}
        className="mt-3 inline-flex min-h-10 items-center text-sm font-semibold text-forest underline underline-offset-4 hover:text-forest-deep"
      >
        Open the full nutrition page
      </Link>
    </section>
  );
}
