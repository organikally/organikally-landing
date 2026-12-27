import Link from 'next/link';
import { Plus } from 'lucide-react';
import JsonLd from '@/components/seo/JsonLd';
import LibraryBody from '@/components/library/LibraryBody';
import PageList from '@/components/library/PageList';
import Picture from '@/components/library/Picture';
import ProductCallout from '@/components/library/ProductCallout';
import RichText, { plainText } from '@/components/library/RichText';
import { CARD } from '@/components/store/ui/styles';
import { formatDate } from '@/lib/format';
import { getEntry, getSources, neighbours, pagePath, relatedPages } from '@/lib/library';
import { coverMedia, pageFigures } from '@/lib/library/media';
import { coverFor } from '@/lib/library/meta';
import { releaseDate } from '@/lib/library/release';
import { getTopic } from '@/lib/library/topics';
import type { LibraryPage, LibraryRecipe } from '@/lib/library/types';
import { allRecipes } from '@/lib/recipes';
import { shelfFor } from '@/lib/recipes/shelf';
import { breadcrumbSchema, faqPageSchema, libraryRecipeSchema } from '@/lib/schema';
import { getProducts } from '@/lib/store/api';
import CookWith from './CookWith';
import MoreRecipes from './MoreRecipes';
import RecipeView from './RecipeView';

/** A recipe from the kitchen guides: the picture-led recipe, then its notes, questions and sources. */
export default async function GuideRecipe({
  page,
  recipe: r,
}: {
  page: LibraryPage;
  recipe: LibraryRecipe;
}) {
  const topic = getTopic(page.topic)!;
  const published = releaseDate(getEntry(page.slug)!);
  const cover = coverFor(page);
  const photo = coverMedia(page.slug);
  const figures = pageFigures(page.slug);
  const path = pagePath(page);
  const sources = getSources(page.sources);
  const { prev, next } = neighbours(page.slug, page.topic);
  const [all, shop] = await Promise.all([
    allRecipes(),
    // The recipe matters more than the shelf: without the shop, the page still opens.
    getProducts({ page_size: 100 }).catch(() => null),
  ]);
  const products = shelfFor(r.ingredients, shop?.items ?? []);
  const faq = page.faq.map((f) => ({ q: f.q, a: plainText(f.a) }));

  return (
    <>
      <JsonLd
        data={[
          libraryRecipeSchema(page, r, cover, published, figures.steps),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: topic.name, path: `/topics/${topic.slug}/` },
            { name: page.title, path },
          ]),
          ...(faq.length ? [faqPageSchema(faq)] : []),
        ]}
      />
      <RecipeView
        recipe={{
          title: page.title,
          lead: <RichText text={page.intro} />,
          hero: {
            src: cover,
            srcSet: photo ? `${photo.small} 640w, ${photo.src} 1200w` : undefined,
            alt: photo?.alt ?? page.title,
          },
          prep: r.prepMin,
          cook: r.cookMin,
          servings: r.servings,
          groups: r.ingredients.map((g) => ({ heading: g.group, items: g.items })),
          steps: r.steps.map((text, i) => ({
            text,
            image: figures.steps[i]?.src ?? null,
            alt: figures.steps[i]?.alt ?? '',
          })),
          tips: [],
        }}
      >
        <div className="mt-16 grid grid-cols-1 items-start gap-8 lg:mt-24 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12">
          <div className="min-w-0">
            <LibraryBody blocks={page.body} figures={figures.blocks} />
            {figures.rest.map((f) => (
              <Picture key={f.src} figure={f} className="mt-6 max-w-md" />
            ))}
          </div>
          <aside className="space-y-6 lg:sticky lg:top-40">
            {page.faq.length > 0 && (
              <section aria-labelledby="questions" className={CARD}>
                <h2 id="questions" className="text-title">
                  Questions
                </h2>
                <div className="mt-2 divide-y divide-line">
                  {page.faq.map((f) => (
                    <details key={f.q} className="group">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-copy font-semibold text-ink [&::-webkit-details-marker]:hidden">
                        {f.q}
                        <Plus
                          className="h-5 w-5 shrink-0 text-forest transition-transform duration-300 group-open:rotate-45"
                          aria-hidden="true"
                        />
                      </summary>
                      <p className="pb-6 text-copy text-ink">
                        <RichText text={f.a} />
                      </p>
                    </details>
                  ))}
                </div>
              </section>
            )}
            <div className="space-y-3 px-6 text-note text-ink-muted md:px-8">
              <p>The Organikally Kitchen, {formatDate(published)}</p>
              {sources.length > 0 && (
                <>
                  <h2 className="font-sans text-note font-semibold text-ink">Sources</h2>
                  <ul className="space-y-2">
                    {sources.map((s) => (
                      <li key={s.url}>
                        <a
                          href={s.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline underline-offset-2"
                        >
                          {s.publisher}: {s.title}
                        </a>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <p>
                General information about food and kitchen practice, not medical advice. For a
                health concern, ask a doctor or a registered dietitian.
              </p>
            </div>
          </aside>
        </div>

        {products.length > 0 ? (
          <CookWith products={products} />
        ) : (
          <ProductCallout product={topic.product} title="From our shelf" />
        )}
        <MoreRecipes all={all} href={path} />
        <PageList title="Read next" pages={relatedPages(page)} />
        <nav
          aria-label="More in this topic"
          className="mt-12 flex flex-col gap-4 text-copy sm:flex-row sm:justify-between"
        >
          {prev && (
            <Link
              href={pagePath(prev)}
              className="max-w-xs text-ink underline-offset-4 hover:underline"
            >
              <span className="block text-note text-ink-muted">Previous</span>
              {prev.title}
            </Link>
          )}
          {next && (
            <Link
              href={pagePath(next)}
              className="max-w-xs text-ink underline-offset-4 hover:underline sm:ml-auto sm:text-right"
            >
              <span className="block text-note text-ink-muted">Next</span>
              {next.title}
            </Link>
          )}
        </nav>
      </RecipeView>
    </>
  );
}
