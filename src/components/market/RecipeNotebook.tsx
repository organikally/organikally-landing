import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { RecipeCard } from '@/lib/store/types';

/** Recipes as a spiral notebook: a green cover with the title, the dishes on the page. */
export default function RecipeNotebook({
  title,
  text,
  recipes,
}: {
  title: string;
  text: string;
  recipes: RecipeCard[];
}) {
  if (recipes.length === 0) return null;
  return (
    <section aria-labelledby="recipes" className="mt-8 flex flex-col lg:mt-10 lg:flex-row">
      <div className="market-cover flex items-center justify-between gap-4 rounded-t-[32px] bg-forest p-6 text-paper lg:w-64 lg:shrink-0 lg:flex-col lg:items-end lg:justify-center lg:rounded-l-[40px] lg:rounded-r-[24px] lg:p-10 lg:text-right">
        <div>
          <h2 id="recipes" className="text-title !text-paper">
            {title}
          </h2>
          <p className="mt-2 hidden text-copy lg:block">{text}</p>
        </div>
        <Link
          href="/recipes/"
          className="inline-flex min-h-10 shrink-0 items-center gap-2 text-copy font-semibold text-market-haldi underline-offset-4 hover:underline"
        >
          All recipes
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
      <div className="market-page relative min-w-0 flex-1 rounded-b-[32px] bg-white p-6 lg:rounded-[40px] lg:rounded-l-[24px] lg:py-8 lg:pl-12 lg:pr-8">
        <ul className="no-scrollbar flex snap-x gap-6 overflow-x-auto pb-1">
          {recipes.map((r) => (
            <li key={r.id} className="w-72 shrink-0 snap-start lg:w-80">
              <Link href={`/recipes/${r.slug}/`} className="group block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={r.hero_image}
                  alt=""
                  width={640}
                  height={420}
                  loading="lazy"
                  className="aspect-[3/2] w-full rounded-[20px] object-cover"
                />
                <span className="relative mx-4 -mt-10 block rounded-[20px] bg-white p-4 shadow-md transition-transform duration-300 ease-brand group-hover:-translate-y-1">
                  <span className="block text-copy font-semibold text-ink">{r.title}</span>
                  <span className="block text-note text-ink-muted">
                    {r.total_min} minutes, serves {r.servings}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
