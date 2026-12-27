'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { StorefrontProduct } from '@/lib/store/types';
import QuickAdd from './QuickAdd';
import { rupees } from './money';
import { sceneAt, scenes, shortNames, type Scene } from './scenes';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};

/** The plain wall above each phone picture carries on in its own colour on tall screens. */
const wall: Record<string, string> = {
  sunrise: '#d5cfc8',
  morning: '#dad4ce',
  noon: '#dbd6d2',
  evening: '#e0b999',
  night: '#261f12',
};

function Art({ name, eager = false }: { name: string; eager?: boolean }) {
  return (
    <picture className="absolute inset-0 block" style={{ backgroundColor: wall[name] }}>
      <source media="(max-aspect-ratio: 1/1)" srcSet={`/media/home/phone-${name}.webp`} width={941} height={1672} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/media/home/day-${name}.webp`}
        alt=""
        width={1672}
        height={941}
        decoding="async"
        fetchPriority={eager ? 'high' : 'low'}
        className="kitchen-art"
      />
    </picture>
  );
}

/**
 * The top of the homepage: one kitchen, one fixed camera, five lights. The picture stays
 * put while the words scroll over it, and each scene fades its own light in. Without
 * script the first picture stays and every word is still readable in order.
 */
export default function DayStory({ products }: { products: Record<string, StorefrontProduct> }) {
  const root = useRef<HTMLDivElement>(null);
  const camera = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);
  const parts = useRef<(HTMLElement | null)[]>([]);
  const words = useRef<(HTMLDivElement | null)[]>([]);
  const hero = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(-1);
  const [now, setNow] = useState<number | null>(null);
  // Later lights are fetched after the first screen is up, so they never slow it down.
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setNow(sceneAt(new Date().getHours()));
    const id = window.setTimeout(() => setReady(true), 600);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    let raf = 0;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const draw = () => {
      raf = 0;
      const vh = window.innerHeight;
      const box = root.current?.getBoundingClientRect();
      if (!box) return;
      const travelled = clamp(-box.top / Math.max(1, box.height - vh));
      if (camera.current && !still) camera.current.style.transform = `scale(${1 + travelled * 0.05})`;
      if (hero.current) hero.current.style.opacity = String(1 - ease((-box.top / vh - 0.2) / 0.4));

      let current = -1;
      let progress = 0;
      parts.current.forEach((el, i) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const entered = (vh - r.top) / vh;
        const layer = layers.current[i];
        if (layer) layer.style.opacity = String(ease((entered - 0.3) / 0.45));
        const text = words.current[i];
        if (text) {
          const appear = ease((entered - 0.6) / 0.3);
          const leave = ease((r.bottom / vh - 0.5) / 0.35);
          text.style.opacity = String(Math.min(appear, leave));
          if (!still) text.style.transform = `translateY(${(1 - appear) * 32}px)`;
        }
        if (entered > 0.55) {
          current = i;
          progress = i + clamp((entered - 0.55) / (r.height / vh));
        }
      });
      if (fill.current) fill.current.style.transform = `scaleX(${clamp(progress / scenes.length)})`;
      setActive(current);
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
  }, [ready]);

  const dark = !!scenes[active]?.dark;
  const nowScene = now === null ? undefined : scenes[now];

  return (
    <div ref={root} className="relative bg-[#cfcac3]">
      <div className="sticky top-0 h-svh overflow-hidden">
        <div ref={camera} className="absolute inset-0 origin-bottom-right will-change-transform">
          <div className="absolute inset-0">
            <Art name="sunrise" eager />
          </div>
          {scenes.map((s, i) => (
            <div
              key={s.id}
              ref={(el) => {
                layers.current[i] = el;
              }}
              className="absolute inset-0 opacity-0"
            >
              {ready && <Art name={s.art} />}
            </div>
          ))}
        </div>

        <nav
          aria-label="Times of day"
          className={`day-glass absolute inset-x-2 top-20 z-10 overflow-hidden rounded-[20px] transition-opacity duration-300 md:visible md:inset-x-auto md:bottom-6 md:left-6 md:top-auto md:w-[27vw] md:min-w-[336px] md:max-w-[480px] ${dark ? 'day-glass-dark' : ''} ${active < 0 ? 'invisible opacity-0 md:opacity-100' : ''}`}
        >
          <ol className="grid grid-cols-4">
            {scenes.map((s, i) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  aria-current={active === i ? 'step' : undefined}
                  className={`flex h-14 flex-col items-center justify-center transition-colors duration-300 md:h-[72px] ${
                    active === i ? (dark ? 'bg-yellow text-ink' : 'bg-forest text-paper') : dark ? 'text-paper hover:bg-paper/10' : 'text-ink hover:bg-paper/50'
                  }`}
                >
                  <span lang="hi" className="font-deva text-lead !leading-6">{s.hindi}</span>
                  <span className="text-note">
                    {s.english}
                    {now === i && <span className="hidden md:inline">, now</span>}
                  </span>
                </a>
              </li>
            ))}
          </ol>
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-ink/10">
            <span ref={fill} className="block h-full origin-left scale-x-0 bg-yellow-deep" />
          </span>
        </nav>
      </div>

      <div className="pointer-events-none relative -mt-[100svh]">
        <section aria-labelledby="home-title" className="pointer-events-none h-[115svh]">
          <div ref={hero} className="flex h-svh flex-col px-4 pt-[88px] md:justify-center md:px-6 md:pb-28 md:pt-20">
            <div className="hero-enter pointer-events-auto md:w-[34vw]">
              <h1 id="home-title" className="text-poster">
                First roti to last tadka.
              </h1>
              <p className="mt-3 text-copy text-ink md:mt-6 md:max-w-[34ch] md:text-lead" style={{ '--i': 1 } as React.CSSProperties}>
                Atta, dals, gur, khand and cold-pressed oil for a whole day of home cooking.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 md:mt-8" style={{ '--i': 2 } as React.CSSProperties}>
                <Link
                  href="/store/"
                  className="inline-flex h-14 items-center rounded-full bg-forest px-8 text-copy font-semibold text-paper transition duration-200 ease-brand hover:bg-forest-deep active:scale-[0.98]"
                >
                  Shop the pantry
                </Link>
                {nowScene && (
                  <a
                    href={`#${nowScene.id}`}
                    className="hidden h-12 items-center gap-2 text-copy font-semibold text-forest underline-offset-4 hover:underline md:inline-flex"
                  >
                    See what {nowScene.english.toLowerCase()} needs
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          </div>
        </section>

        {scenes.map((s, i) => (
          <section
            key={s.id}
            id={s.id}
            data-scene
            aria-labelledby={`${s.id}-title`}
            ref={(el) => {
              parts.current[i] = el;
            }}
            className="pointer-events-none h-[130svh]"
          >
            <div className="sticky top-0 flex h-svh flex-col px-4 pt-36 md:justify-center md:px-6 md:pb-28 md:pt-20">
              <div
                ref={(el) => {
                  words.current[i] = el;
                }}
                className={`scene-words pointer-events-auto md:w-[28vw] md:min-w-[336px] ${s.dark ? 'text-paper' : 'text-ink'}`}
              >
                <SceneWords scene={s} products={products} />
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

function SceneWords({ scene, products }: { scene: Scene; products: Record<string, StorefrontProduct> }) {
  const items = scene.products.flatMap((slug) => products[slug] ?? []);
  const go = scene.dark ? 'text-yellow' : 'text-forest';
  return (
    <>
      <h2 id={`${scene.id}-title`} className="text-head !text-current">
        {scene.title}
      </h2>
      <p className="mt-4 hidden max-w-[46ch] text-copy md:block">{scene.body}</p>
      {items.length > 0 && (
        <ul className={`day-glass mt-4 rounded-[20px] px-4 py-1 text-ink md:mt-8 md:max-w-[400px] md:py-2 md:pl-6 ${scene.dark ? 'day-glass-lit' : ''}`}>
          {items.map((p) => (
            <li key={p.id} className="flex min-h-14 items-center gap-4 md:min-h-16">
              <Link href={`/store/${p.slug}/`} className="min-w-0 flex-1 text-copy font-semibold underline-offset-4 hover:underline">
                {shortNames[p.slug] ?? p.name}
                {p.pack_size && <span className="font-normal"> {p.pack_size}</span>}
              </Link>
              <span className="tnum text-copy font-semibold">{rupees(p.price_paise)}</span>
              <QuickAdd product={p} />
            </li>
          ))}
        </ul>
      )}
      <p className="mt-4 hidden flex-col items-start text-copy font-semibold md:flex">
        <Link href={scene.shop.href} className={`inline-flex min-h-10 items-center gap-2 underline-offset-4 hover:underline ${go}`}>
          {scene.shop.label}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link href={`/recipes/${scene.recipe.slug}/`} className={`inline-flex min-h-10 items-center underline-offset-4 hover:underline ${go}`}>
          Cook {scene.recipe.label.charAt(0).toLowerCase() + scene.recipe.label.slice(1)}
        </Link>
      </p>
    </>
  );
}
