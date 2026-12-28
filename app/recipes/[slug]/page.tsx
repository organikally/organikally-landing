import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/seo/JsonLd';
import LibraryArticle from '@/components/library/LibraryArticle';
import { ours, stockFirst } from '@/components/market/data';
import CookWith from '@/components/recipes/CookWith';
import GuideRecipe from '@/components/recipes/GuideRecipe';
import MoreRecipes from '@/components/recipes/MoreRecipes';
import RecipeView from '@/components/recipes/RecipeView';
import { getRecipe } from '@/lib/store/api';
import { getPage } from '@/lib/library';
import { libraryMetadata } from '@/lib/library/meta';
import { allRecipes, stepPhotos } from '@/lib/recipes';
import { recipeSchema, storeBreadcrumbSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

// Recipe detail — the Recipe rich-result page (RECIPES CONTRACT §4). ISR via the
// tagged fetch; an admin edit/publish revalidates the `recipes` tag on demand.
export const revalidate = 300;

type Params = { slug: string };

// None are built ahead, but this line is what lets a recipe be kept after its first visit
// instead of being made again for everyone.
export const generateStaticParams = (): Params[] => [];

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { slug } = await params;
  if (getPage('recipes', slug)) return libraryMetadata('recipes', slug);
  const recipe = await getRecipe(slug);
  if (!recipe) return { title: 'Recipe not found' };
  const title = recipe.seo_title || recipe.title;
  const description = recipe.seo_description || recipe.subtitle || recipe.description.slice(0, 158);
  const path = recipe.canonical_path || `/recipes/${recipe.slug}/`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'article',
      title: `${title} · Organikally`,
      description,
      url: `${SITE_URL}${path}`,
      images: [
        { url: recipe.og_image || recipe.hero_image, width: 1300, height: 866, alt: recipe.title },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} · Organikally`,
      description,
      images: [recipe.og_image || recipe.hero_image],
    },
  };
}

export default async function RecipePage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const own = getPage('recipes', slug);
  if (own)
    return own.recipe ? (
      <GuideRecipe page={own} recipe={own.recipe} />
    ) : (
      <LibraryArticle page={own} />
    );
  const [recipe, all] = await Promise.all([getRecipe(slug), allRecipes()]);
  if (!recipe) notFound();

  const photos = stepPhotos(recipe.slug, recipe.steps.length);
  const products = stockFirst(recipe.related_products).slice(0, 4);

  return (
    <>
      <JsonLd
        data={[
          recipeSchema(recipe, photos),
          storeBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Recipes', path: '/recipes/' },
            { name: recipe.title, path: recipe.canonical_path || `/recipes/${recipe.slug}/` },
          ]),
        ]}
      />
      <RecipeView
        recipe={{
          title: recipe.title,
          lead: recipe.subtitle || recipe.description,
          hero: { src: ours(recipe.hero_image), alt: recipe.title },
          prep: recipe.prep_min,
          cook: recipe.cook_min,
          servings: recipe.servings,
          groups: recipe.ingredients,
          steps: recipe.steps.map((text, i) => ({
            text,
            image: photos[i] ?? null,
            alt: `${recipe.title}, step ${i + 1}`,
          })),
          tips: recipe.tips,
        }}
      >
        {recipe.video_url && (
          <section aria-labelledby="video" className="mt-16 lg:mt-24">
            <h2 id="video" className="text-head">
              Watch how it&apos;s made
            </h2>
            <video
              src={recipe.video_url}
              poster={ours(recipe.hero_image)}
              controls
              preload="none"
              playsInline
              className="mt-8 aspect-video w-full rounded-card bg-ink/5 object-contain"
            />
          </section>
        )}
        {recipe.subtitle && (
          <p className="mt-16 max-w-3xl text-pretty text-lead text-ink lg:mt-24">
            {recipe.description}
          </p>
        )}
        <CookWith products={products} />
        <MoreRecipes all={all} href={`/recipes/${recipe.slug}/`} />
      </RecipeView>
    </>
  );
}
