import type { RecipeCardView } from '@/lib/recipes';
import RecipeCardItem from './RecipeCardItem';

/** Dishes of the same kind first, then the nearest in time. */
export default function MoreRecipes({ all, href }: { all: RecipeCardView[]; href: string }) {
  const me = all.find((r) => r.href === href);
  const away = (r: RecipeCardView) =>
    (r.kind === me?.kind ? 0 : 1000) + Math.abs(r.minutes - (me?.minutes ?? 0));
  const picks = all
    .filter((r) => r.href !== href)
    .sort((a, b) => away(a) - away(b))
    .slice(0, 4);
  if (picks.length === 0) return null;
  return (
    <section aria-labelledby="more-recipes" className="mt-16 lg:mt-24">
      <h2 id="more-recipes" className="text-head">
        Cook next
      </h2>
      <ul className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 md:gap-x-6 lg:grid-cols-4">
        {picks.map((r) => (
          <li key={r.href}>
            <RecipeCardItem recipe={r} />
          </li>
        ))}
      </ul>
    </section>
  );
}
