'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

const makers = [
  { id: 'chakki', name: 'Stone chakki', at: 'door-chakki', body: 'Khapli wheat is ground slowly between two stones.' },
  { id: 'ghani', name: 'Kachi ghani', at: 'door-ghani', body: 'Mustard seed is pressed slowly, with no added heat and nothing refined out.' },
  { id: 'soop', name: 'Soop', at: 'door-soop', body: 'Dals are cleaned and sorted, then packed whole or split.' },
];

/**
 * The next dawn. The room starts dark with only the open door lit, and the light comes up
 * as you walk towards it. Ends on the same dark stone floor the footer is made of.
 */
export default function Doorway() {
  const root = useRef<HTMLElement>(null);
  const night = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let raf = 0;
    const draw = () => {
      raf = 0;
      const r = root.current?.getBoundingClientRect();
      if (!r) return;
      const seen = (window.innerHeight - r.top) / window.innerHeight;
      const light = Math.min(1, Math.max(0, (seen - 0.45) / 0.5));
      if (night.current) night.current.style.opacity = String(1 - light);
      if (words.current) words.current.style.opacity = String(Math.min(1, Math.max(0, (light - 0.5) * 2)));
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  return (
    <section ref={root} aria-labelledby="door-title" className="relative overflow-hidden bg-forest-deep">
      <div className="door-stage">
        <picture>
          <source media="(max-aspect-ratio: 1/1)" srcSet="/media/home/phone-doorway.webp" width={941} height={1672} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home/doorway.webp"
            alt="An open kitchen door at dawn: a stone chakki and a tray of dals on the threshold, a wooden oil press in the courtyard, and wheat and mustard beyond"
            width={1672}
            height={941}
            loading="lazy"
            className="block h-full w-full"
          />
        </picture>
        <div ref={night} aria-hidden="true" className="door-night opacity-0">
          <span />
        </div>
        {makers.map((m) => (
          <span key={m.id} aria-hidden="true" className={`door-label day-glass ${m.at}`}>
            {m.name}
          </span>
        ))}
      </div>
      <div ref={words} className="door-words">
        <h2 id="door-title" className="text-head">
          Tomorrow starts out here.
        </h2>
        <dl className="mt-6 grid gap-4 md:mt-8">
          {makers.map((m) => (
            <div key={m.id}>
              <dt className="text-copy font-semibold">{m.name}</dt>
              <dd className="text-copy">{m.body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-6 flex flex-wrap gap-x-8 gap-y-2 text-copy font-semibold text-forest">
          <Link href="/process/" className="inline-flex min-h-12 items-center gap-2 underline-offset-4 hover:underline">
            How the oil is made
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link href="/farmers/" className="inline-flex min-h-12 items-center underline-offset-4 hover:underline">
            Meet the farmers
          </Link>
        </p>
      </div>
    </section>
  );
}
