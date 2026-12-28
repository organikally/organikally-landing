import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import PackBack from '@/components/story/PackBack';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import { storeBreadcrumbSchema } from '@/lib/schema';
import { getLegal } from '@/lib/store/api';
import { made, madeHref } from '@/lib/story/made';
import AuthenticityCheck from './AuthenticityCheck';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Product authentication',
  description:
    'What to check on an Organikally pack: the packing date, use-by date, batch number and FSSAI number, plus the colour and smell of a real cold-pressed oil.',
  alternates: { canonical: '/product-authentication/' },
};

const PICTURE: Record<string, string> = {
  chakki: 'atta-4',
  ghani: 'oil-4',
  kadhai: 'gur-4',
  soop: 'dal-4',
};
const FOOD: Record<string, string> = { atta: 'Atta', oil: 'Mustard oil', gur: 'Gur', dal: 'Dal' };

/** How a buyer confirms a pack alone: what is printed on it, then what the food itself says. */
export default async function ProductAuthenticationPage() {
  const legal = await getLegal();
  return (
    <StoryShell>
      <JsonLd
        data={storeBreadcrumbSchema([
          { name: 'Home', path: '/' },
          { name: 'Check a product', path: '/product-authentication/' },
        ])}
      />
      <StoryTitle title="Pack palat ke dekho">
        Turn the pack around. Four things are printed on every one, and each tells you something.
      </StoryTitle>
      <PackBack licence={legal?.fssai?.trim() || null} />

      <div className="mt-16 lg:mt-24">
        <AuthenticityCheck />
      </div>

      <section aria-labelledby="home" className="mt-16 lg:mt-24">
        <h2 id="home" className="text-head">
          Now open it
        </h2>
        <p className="mt-4 max-w-2xl text-copy text-ink md:text-lead">
          Your eyes know before any code does. Here is what to look for.
        </p>
        <ul className="mt-8 grid gap-4 md:grid-cols-2 md:gap-6">
          {made.map((m) => (
            <li key={m.id}>
              <Link
                href={madeHref(m.id)}
                className={`group flex h-full items-center gap-4 rounded-card p-6 md:gap-6 ${m.panel}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/media/story/${PICTURE[m.id]}.webp`}
                  alt=""
                  width={160}
                  height={160}
                  loading="lazy"
                  className="h-24 w-24 shrink-0 object-contain md:h-32 md:w-32"
                />
                <span>
                  <h3 className="text-title">{FOOD[m.makes]}</h3>
                  <span className="mt-2 block text-pretty text-copy text-ink">{m.checks.dekho}</span>
                  <span className="mt-3 inline-flex items-center gap-2 text-copy font-semibold text-ink underline-offset-4 group-hover:underline">
                    Smell and touch it too
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-16 flex flex-wrap items-center justify-between gap-6 rounded-[32px] bg-forest p-6 text-paper md:p-12 lg:mt-24 lg:rounded-[40px]">
        <div>
          <h2 className="text-head !text-paper">Something not right?</h2>
          <p className="mt-3 max-w-xl text-copy md:text-lead">
            If a pack looks or smells off, tell us and add the batch number. We would rather know.
          </p>
        </div>
        <Link
          href="/contact/"
          className="inline-flex h-14 items-center rounded-full bg-yellow px-8 text-copy font-semibold text-ink transition hover:bg-yellow-deep active:scale-[0.98]"
        >
          Tell us
        </Link>
      </section>
    </StoryShell>
  );
}
