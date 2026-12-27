import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getNutrition, nutritionPath, nutritionSlugs } from '@/lib/nutrition';

// The page a pack's code opens. The address is printed on packs, so it must not change.
export const dynamicParams = false;

type Params = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return nutritionSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const item = getNutrition(slug);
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
  const item = getNutrition(slug);
  if (!item) notFound();

  return (
    <div className="min-h-dvh bg-paper">
      <header className="border-b border-line">
        <div className="mx-auto max-w-xl px-5 py-4">
          <Link href="/" className="inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/organikally-wordmark.webp" alt="Organikally" className="h-9 w-auto" />
          </Link>
        </div>
      </header>

      <main id="main" className="mx-auto max-w-xl px-5 pb-20 pt-10">
        <h1 className="t-title text-ink">{item.name}</h1>

        <table className="mt-8 w-full border-collapse text-left">
          <caption className="pb-3 text-left text-ink-muted">
            <span className="block text-lg font-semibold text-ink">Nutrition facts</span>
            Per {item.per}, approximate values
          </caption>
          <tbody className="border-t-2 border-ink">
            {item.rows.map((r) => (
              <tr key={r.label} className="border-b border-line">
                <th
                  scope="row"
                  className={`py-3 pr-4 ${r.sub ? 'pl-5 font-normal text-ink-muted' : 'font-semibold text-ink'}`}
                >
                  {r.label}
                </th>
                <td className="tnum whitespace-nowrap py-3 text-right text-ink">{r.value}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {item.ingredients && (
          <p className="mt-8 text-ink-muted">
            <strong className="font-semibold text-ink">Ingredients:</strong> {item.ingredients}
          </p>
        )}
        {item.allergen && <p className="mt-2 font-semibold text-ink">{item.allergen}</p>}

        <p className="mt-8 text-sm text-ink-muted">
          Figures can vary a little from batch to batch.
        </p>
        <Link
          href="/store/"
          className="mt-8 inline-flex min-h-11 items-center rounded-full bg-forest px-6 font-semibold text-paper transition-colors hover:bg-forest-deep"
        >
          Visit the store
        </Link>
      </main>
    </div>
  );
}
