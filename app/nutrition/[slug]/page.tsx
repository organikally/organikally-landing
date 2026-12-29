import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cardPhoto } from '@/components/market/data';
import { factsFor, nutritionPath, nutritionSlugs } from '@/lib/nutrition';
import { getProductForFacts } from '@/lib/store/api';
import { mainShot } from '@/lib/store/packs';

// The page a pack's code opens. The address is printed on packs, so it must not change.
// Packs added later in the admin get their page the first time their code is opened.
export const revalidate = 300;

/** The pack's own picture, when we have one on this site. */
const pictureOf = (slug: string) =>
  [`/media/home2/cards/${slug}.webp`, mainShot(slug)].find((p) =>
    existsSync(path.join(process.cwd(), 'public', p)),
  );

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return nutritionSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const item = factsFor(slug, await getProductForFacts(slug));
  if (!item) return { title: 'Nutrition facts not found', robots: { index: false } };
  const title = `${item.name} nutrition facts`;
  const description = `Nutrition facts for Organikally ${item.name}, per ${item.per}.`;
  return {
    title,
    description,
    alternates: { canonical: nutritionPath(slug) },
    robots: { index: false, follow: true },
    openGraph: { title: `${title} · Organikally`, description },
  };
}

export default async function NutritionPage({ params }: Params) {
  const { slug } = await params;
  const product = await getProductForFacts(slug);
  const item = factsFor(slug, product);
  if (!item) notFound();

  // The shop's own picture first: files on disk cannot be looked up once the site is running.
  const picture = (product && cardPhoto(product)) || pictureOf(slug);

  return (
    <div className="min-h-dvh bg-market-ground">
      <header className="mx-auto max-w-xl px-5 pt-6">
        <Link href="/" className="inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/organikally-wordmark.webp" alt="Organikally" width={161} height={40} className="h-10 w-auto" />
        </Link>
      </header>

      <main id="main" className="mx-auto max-w-xl px-5 pb-16 pt-6">
        <div className="flex items-stretch justify-between gap-4 overflow-hidden rounded-card bg-market-haldi">
          <h1 className="self-center p-6 text-[2rem] !leading-10">{item.name}</h1>
          {picture && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture} alt="" width={176} height={176} className="min-h-36 w-36 shrink-0 object-cover sm:w-44" />
          )}
        </div>

        <div className="mt-4 rounded-card bg-white p-6">
          <table className="w-full border-collapse text-left text-copy text-ink">
            <caption className="pb-4 text-left">
              <span className="block font-display text-title">Nutrition facts</span>
              Per {item.per}, approximate values
            </caption>
            <tbody>
              {item.rows.map((r) => (
                <tr key={r.label} className={r.sub ? '' : 'border-t border-line'}>
                  <th scope="row" className={`py-3 pr-4 ${r.sub ? 'pl-6 pt-0 font-normal' : 'font-semibold'}`}>
                    {r.label}
                  </th>
                  <td className={`tnum whitespace-nowrap py-3 text-right ${r.sub ? 'pt-0' : 'font-semibold'}`}>
                    {r.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {item.ingredients && (
            <p className="mt-6 text-copy text-ink">
              <strong className="font-semibold">Ingredients:</strong> {item.ingredients}
            </p>
          )}
          {item.allergen && <p className="mt-2 text-copy font-semibold text-ink">{item.allergen}</p>}
          <p className="mt-4 text-note text-ink-muted">Figures can vary a little from batch to batch.</p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/store/"
            className="inline-flex min-h-14 items-center rounded-full bg-forest px-8 text-copy font-semibold text-paper transition hover:bg-forest-deep active:scale-[0.98]"
          >
            Visit the shop
          </Link>
          <Link
            href="/recipes/"
            className="inline-flex min-h-14 items-center rounded-full bg-white px-8 text-copy font-semibold text-ink transition hover:bg-market-pista"
          >
            See recipes
          </Link>
        </div>
      </main>
    </div>
  );
}
