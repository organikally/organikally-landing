import Link from 'next/link';
import Dial from '@/components/recipes/Dial';
import RecipeCardItem from '@/components/recipes/RecipeCardItem';
import type { RecipeCardView } from '@/lib/recipes';
import { timeLabel } from '@/lib/recipes/time';

/** Dishes cooked with this pack. Left out when there are none. */
export default function PackRecipes({ recipes }: { recipes: RecipeCardView[] }) {
  if (recipes.length === 0) return null;
  return (
    <section aria-labelledby="pack-recipes" className="mt-16 border-t border-line pt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2 id="pack-recipes" className="t-subtitle font-semibold text-ink">
          Cook with this pack
        </h2>
        <Link href="/recipes/" className="font-semibold text-yellow-ink hover:underline">
          All recipes
        </Link>
      </div>
      {recipes.length === 1 ? (
        <OneDish recipe={recipes[0]!} />
      ) : (
        // On phones the dishes sit in one row to swipe, so the page stays short.
        <ul
          className={`no-scrollbar -mx-4 mt-6 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 md:mx-0 md:grid md:gap-6 md:px-0 ${
            recipes.length === 2 ? 'md:grid-cols-2 lg:gap-14' : 'md:grid-cols-3'
          }`}
        >
          {recipes.map((r) => (
            <li key={r.href} className="w-60 shrink-0 snap-start md:w-auto">
              <RecipeCardItem recipe={r} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** A single dish gets the picture on one side and its name on the other. */
function OneDish({ recipe: r }: { recipe: RecipeCardView }) {
  return (
    <Link
      href={r.href}
      className="group mt-6 grid overflow-hidden rounded-card border border-line bg-surface md:grid-cols-2"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={r.image}
        alt=""
        width={900}
        height={600}
        loading="lazy"
        className="aspect-[3/2] h-full w-full object-cover"
      />
      <div className="flex flex-col justify-center p-6 lg:p-12">
        <h3 className="t-title font-semibold text-ink">{r.name}</h3>
        {r.note && <span className="mt-2 text-ink-muted">{r.note}</span>}
        <span className="tnum mt-4 flex items-center gap-2 text-ink-muted">
          <Dial minutes={r.minutes} />
          {timeLabel(r.minutes)}
        </span>
        <span className="mt-6 font-semibold text-forest underline underline-offset-4 group-hover:text-forest-deep">
          See the recipe
        </span>
      </div>
    </Link>
  );
}
