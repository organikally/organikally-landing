import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const PLACES = {
  farm: {
    href: '/farmers/',
    label: 'The farmer’s year',
    image: 'farm-harvest-800',
    alt: 'Farmers cutting wheat',
  },
  made: {
    href: '/process/',
    label: 'How it is made',
    image: 'yard-800',
    alt: 'A courtyard with a wooden oil press, a stone chakki and an iron pan',
  },
  shop: {
    href: '/store/',
    label: 'Shop the shelf',
    image: 'shelf-whole-800',
    alt: 'Khand, mustard oil, khapli atta, toor dal and gur on a kitchen shelf',
  },
} as const;

/** Two picture doors to the other pages of the story. */
export default function NextStory({ to }: { to: readonly (keyof typeof PLACES)[] }) {
  return (
    <nav aria-label="Read next" className="mt-16 grid gap-6 md:grid-cols-2 lg:mt-24">
      {to.map((key) => {
        const p = PLACES[key];
        return (
          <Link
            key={key}
            href={p.href}
            className="group relative block overflow-hidden rounded-card lg:rounded-[40px]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/media/story/${p.image}.webp`}
              alt={p.alt}
              width={800}
              height={533}
              loading="lazy"
              className="aspect-[3/2] w-full object-cover transition-transform duration-700 ease-brand group-hover:scale-[1.04]"
            />
            <span className="absolute bottom-4 left-4 inline-flex min-h-12 items-center gap-3 rounded-full bg-white px-6 text-copy font-semibold text-ink transition-colors group-hover:bg-yellow md:bottom-6 md:left-6">
              {p.label}
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
