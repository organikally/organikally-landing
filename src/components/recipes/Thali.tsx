import Link from 'next/link';
import type { RecipeCard } from '@/lib/store/types';
import { timeLabel } from '@/lib/recipes/time';

/** Where each dish stands on the thali photo: centre and width, in percent of the picture. */
const DISHES = [
  { slug: 'yellow-tadka-dal', name: 'Tadka dal', x: 50.5, y: 18.7, w: 30 },
  { slug: 'aloo-sabzi-mustard-oil', name: 'Aloo sabzi', x: 78, y: 34, w: 29 },
  { slug: 'atta-halwa-ghee-gur', name: 'Atta halwa', x: 77.8, y: 64, w: 29 },
  { slug: 'moong-dal-cheela', name: 'Cheela', x: 49.4, y: 79.3, w: 33 },
  { slug: 'kachumber-mustard-oil', name: 'Kachumber', x: 21.7, y: 64, w: 29.5 },
  { slug: 'haldi-doodh-gur', name: 'Haldi doodh', x: 22.4, y: 34.3, w: 29 },
];

/** Six dishes on one plate. Each bowl opens its recipe. */
export default function Thali({ recipes }: { recipes: RecipeCard[] }) {
  return (
    <div className="relative mx-auto aspect-[1181/1210] w-full max-w-[36rem]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/recipes/thali.webp"
        srcSet="/media/recipes/thali-720.webp 720w, /media/recipes/thali.webp 1181w"
        sizes="(min-width: 1024px) 36rem, 100vw"
        alt="A brass thali from above with dal, aloo sabzi, halwa, cheela, kachumber and haldi doodh"
        width={1181}
        height={1210}
        fetchPriority="high"
        className="h-full w-full drop-shadow-2xl"
      />
      <ul>
        {DISHES.map((d) => {
          const recipe = recipes.find((r) => r.slug === d.slug);
          if (!recipe) return null;
          return (
            <li key={d.slug}>
              <Link
                href={`/recipes/${d.slug}/`}
                className="group absolute flex aspect-square -translate-x-1/2 -translate-y-1/2 items-end justify-center rounded-full outline-offset-2 transition hover:ring-4 hover:ring-yellow focus-visible:ring-4 focus-visible:ring-yellow"
                style={{ left: `${d.x}%`, top: `${d.y}%`, width: `${d.w}%` }}
              >
                <span className="tnum translate-y-1/4 whitespace-nowrap rounded-full bg-white px-3 py-1 text-center text-note font-semibold text-ink shadow-md transition group-hover:bg-yellow md:px-4 md:py-2 md:text-copy">
                  {d.name}
                  <span className="hidden font-normal md:inline">
                    , {timeLabel(recipe.total_min)}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
