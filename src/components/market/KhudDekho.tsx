import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

/** Where a board's cream face is on the painting, in percent: left, top, width, height. */
type Face = readonly [number, number, number, number];

const signs: { name: string; line: string; short: string; href: string; wide: Face; tall: Face }[] = [
  {
    name: 'Patthar',
    line: 'Khapli atta, ground whole between two stones.',
    short: 'Stone-ground atta',
    href: '/process/#chakki',
    wide: [5.2, 39, 17.3, 11.6],
    tall: [48.3, 21.7, 44.6, 6.1],
  },
  {
    name: 'No heat',
    line: 'Mustard oil, pressed slowly in a wooden ghani.',
    short: 'Slow-pressed oil',
    href: '/process/#ghani',
    wide: [29.5, 39, 17.3, 11.6],
    tall: [3.3, 37.4, 41.6, 6],
  },
  {
    name: 'No sulphur',
    line: 'Gur from cane juice, boiled in an open pan.',
    short: 'Gur from an open pan',
    href: '/process/#kadhai',
    wide: [52.4, 39, 17.4, 11.6],
    tall: [51.2, 61.4, 42.8, 6.1],
  },
  {
    name: 'Unpolished',
    line: 'Dal that is cleaned and split, never shined.',
    short: 'Dal with no shine',
    href: '/process/#soop',
    wide: [76.5, 39, 17.5, 11.6],
    tall: [2.9, 79.9, 44.2, 6.2],
  },
];

/** A painted village courtyard where the food is made. The words are real text on its blank boards. */
export default function KhudDekho() {
  return (
    <section aria-labelledby="khud" className="mx-auto max-w-[1296px] sm:px-4 lg:px-6">
      <div className="khud-yard relative overflow-hidden sm:rounded-[32px] lg:rounded-[40px]">
        <picture>
          <source
            media="(min-width: 640px)"
            srcSet="/media/home2/khud/yard-1024.webp 1024w, /media/home2/khud/yard.webp 1536w"
            sizes="(min-width: 1296px) 1248px, 100vw"
            width={1536}
            height={992}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/khud/yard-tall.webp"
            srcSet="/media/home2/khud/yard-tall-640.webp 640w, /media/home2/khud/yard-tall.webp 1024w"
            sizes="100vw"
            width={1024}
            height={2636}
            alt="A painted village courtyard. A woman grinds atta on a stone chakki, a man turns a wooden ghani, another stirs gur in an open kadhai, and a woman cleans dal in a bamboo soop."
            loading="lazy"
            className="block h-auto w-full"
          />
        </picture>
        <h2 id="khud" className="khud-title">
          <span>Bolna kya,</span> <span>khud dekho!</span>
        </h2>
        <ul>
          {signs.map((s) => (
            <li
              key={s.name}
              className="khud-board"
              style={
                {
                  '--wl': `${s.wide[0]}%`,
                  '--wt': `${s.wide[1]}%`,
                  '--ww': `${s.wide[2]}%`,
                  '--wh': `${s.wide[3]}%`,
                  '--tl': `${s.tall[0]}%`,
                  '--tt': `${s.tall[1]}%`,
                  '--tw': `${s.tall[2]}%`,
                  '--th': `${s.tall[3]}%`,
                } as React.CSSProperties
              }
            >
              <Link href={s.href} className="group">
                <h3>
                  <span className="underline-offset-4 group-hover:underline">{s.name}</span>
                  <ArrowRight
                    className="transition-transform duration-300 ease-brand group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </h3>
                <p className="hidden lg:block">{s.line}</p>
                <p className="sm:hidden md:block lg:hidden">{s.short}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
