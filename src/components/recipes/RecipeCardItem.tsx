import Link from 'next/link';
import type { RecipeCardView } from '@/lib/recipes';
import { timeLabel } from '@/lib/recipes/time';
import Dial from './Dial';

/** One dish: the photo, the clock on it, the name. */
export default function RecipeCardItem({ recipe: r }: { recipe: RecipeCardView }) {
  return (
    <Link href={r.href} className="group block">
      <span className="relative block overflow-hidden rounded-card bg-market-wheat">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={r.image}
          alt=""
          width={640}
          height={480}
          loading="lazy"
          className="aspect-square w-full object-cover transition-transform duration-500 ease-brand group-hover:scale-[1.04] md:aspect-[4/3]"
        />
        <span className="tnum absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-white py-1 pl-1 pr-3 text-note font-semibold text-ink shadow-md">
          <Dial minutes={r.minutes} />
          {timeLabel(r.minutes)}
        </span>
      </span>
      <span className="mt-3 block text-copy font-semibold text-ink underline-offset-4 group-hover:underline md:text-lead md:!leading-7">
        {r.name}
      </span>
      {r.note && <span className="block text-note text-ink-muted">{r.note}</span>}
    </Link>
  );
}
