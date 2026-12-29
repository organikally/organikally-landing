'use client';

import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
import type { StorefrontProduct } from '@/lib/store/types';
import { hasNewPicture, ours } from './data';
import { stallJars } from './jars';
import { rupees } from './money';
import { useNear, usePaintedLoop } from './usePaintedLoop';

const SHOP = '/store/category/snacks/';

function Place({ href, children }: { href: string | null; children: ReactNode }) {
  return href ? (
    <Link href={href} className="stall-jar group">
      {children}
    </Link>
  ) : (
    <span className="stall-jar group">{children}</span>
  );
}

/**
 * A painted chai stall with the real snack jars on its counter, each with its name and price on
 * a tag. A jar that is not on sale yet says "Soon" and does not link. On a phone the same stall is
 * tall, with the jars two to a shelf.
 */
export default function SnackStall({ products }: { products: Record<string, StorefrontProduct> }) {
  const [stall, near] = useNear<HTMLDivElement>();
  const man = usePaintedLoop<HTMLAnchorElement>(
    near,
    { wide: '/media/home2/snacks/chaiwala.mp4', tall: '/media/home2/snacks/chaiwala-tall.mp4' },
    1023,
  );
  const shown = stallJars((slug) => slug in products);
  const live = shown.some((j) => products[j.slug]);

  return (
    <section aria-labelledby="snacks">
      <div ref={stall} className="stall" style={{ '--n': shown.length } as CSSProperties}>
        {/* The painting sits on white paper; multiplied, the page shows through it. */}
        <div className="stall-paint" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/snacks/stall.webp"
            alt=""
            width={1536}
            height={855}
            loading="lazy"
            className="hidden h-auto w-full lg:block"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/snacks/stall-top.webp"
            alt=""
            width={1024}
            height={755}
            loading="lazy"
            className="block h-auto w-full lg:hidden"
          />
          <div className="stall-shelves lg:hidden" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/media/home2/snacks/stall-foot.webp"
            alt=""
            width={1024}
            height={255}
            loading="lazy"
            className="block h-auto w-full lg:hidden"
          />
          <video
            {...man.video}
            className={`stall-man khud-worker ${man.moving ? 'opacity-100' : 'opacity-0'}`}
          />
        </div>

        <h2 id="snacks" className="stall-sign">
          Chai ke saath kuch?
        </h2>
        <Link
          {...man.host}
          href={live ? SHOP : '/store/'}
          aria-label={live ? 'See all snacks' : 'See the shop'}
          className="stall-man rounded-[24px]"
        />
        <ul className="stall-jars">
          {shown.map(({ slug, name }) => {
            const p = products[slug];
            return (
              <li key={slug}>
                <Place href={p ? `/store/${slug}/` : null}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p && hasNewPicture(slug, p.primary_image) ? ours(p.primary_image) : `/media/home2/snacks/${slug}.webp`}
                    alt=""
                    width={500}
                    height={640}
                    loading="lazy"
                    className="stall-photo"
                  />
                  <span className="stall-tag">
                    <span className="stall-name">
                      <span>{name[0]}</span> <span>{name[1]}</span>
                    </span>
                    <span className="stall-price tnum">{p ? rupees(p.price_paise) : 'Soon'}</span>
                  </span>
                </Place>
              </li>
            );
          })}
        </ul>
      </div>
      {live && (
        <p className="mt-6 text-center lg:mt-8">
          <Link
            href={SHOP}
            className="inline-flex h-12 items-center rounded-full bg-forest px-8 text-copy font-semibold text-paper transition-colors hover:bg-forest-deep"
          >
            See all snacks
          </Link>
        </p>
      )}
    </section>
  );
}
