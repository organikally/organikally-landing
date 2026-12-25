import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import { getEntry, getSources, neighbours, pagePath, relatedPages, releasedPages, scoreAgainst } from '@/lib/library';
import { coverMedia, pageFigures } from '@/lib/library/media';
import { coverFor } from '@/lib/library/meta';
import { releaseDate } from '@/lib/library/release';
import { getTopic } from '@/lib/library/topics';
import type { LibraryPage } from '@/lib/library/types';
import { breadcrumbSchema, faqPageSchema, libraryArticleSchema, libraryRecipeSchema } from '@/lib/schema';
import { formatDate } from '@/lib/format';
import LibraryBody from './LibraryBody';
import PageList from './PageList';
import Picture from './Picture';
import ProductCallout from './ProductCallout';
import RichText, { plainText } from './RichText';

export default function LibraryArticle({ page }: { page: LibraryPage }) {
  const topic = getTopic(page.topic)!;
  const published = releaseDate(getEntry(page.slug)!.order);
  const cover = coverFor(page);
  const photo = coverMedia(page.slug);
  const figures = pageFigures(page.slug);
  const path = pagePath(page);
  const related = relatedPages(page);
  const { prev, next } = neighbours(page.slug, page.topic);
  const sources = getSources(page.sources);
  // Every other topic also points back to the two lead products.
  const shown = new Set([page.slug, ...related.map((r) => r.slug)]);
  const lead = ['mustard-oil', 'atta']
    .filter((t) => t !== page.topic)
    .flatMap((t) => scoreAgainst(page.title, releasedPages(t).filter((e) => !shown.has(e.slug)), 2));
  const faq = page.faq.map((f) => ({ q: f.q, a: plainText(f.a) }));
  const r = page.recipe;

  return (
    <>
      <JsonLd
        data={[
          r
            ? libraryRecipeSchema(page, r, cover, published, figures.steps)
            : libraryArticleSchema(page, [cover, ...figures.all.map((f) => f.src)], published),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: topic.name, path: `/topics/${topic.slug}/` },
            { name: page.title, path },
          ]),
          ...(faq.length ? [faqPageSchema(faq)] : []),
        ]}
      />
      <article className="mx-auto max-w-2xl px-5 pb-24 md:px-10">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
          <Link href="/" className="hover:underline">Home</Link>
          <span aria-hidden="true"> / </span>
          <Link href={`/topics/${topic.slug}/`} className="font-semibold text-yellow-ink hover:underline">
            {topic.name}
          </Link>
        </nav>
        <h1 className="mt-5 text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-tight text-ink">
          {page.title}
        </h1>
        <p className="mt-4 text-sm text-ink-muted">
          The Organikaly Kitchen · {formatDate(published)}
          {r && ` · Prep ${r.prepMin} min · Cook ${r.cookMin} min · Serves ${r.servings}`}
        </p>
        <p className="mt-6 text-xl leading-relaxed text-ink">
          <RichText text={page.intro} />
        </p>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover}
          srcSet={photo ? `${photo.small} 640w, ${photo.src} 1200w` : undefined}
          sizes={photo ? '(min-width: 672px) 592px, 100vw' : undefined}
          alt={photo?.alt ?? `${topic.name}: ${page.title}`}
          width={1200}
          height={800}
          fetchPriority="high"
          className="mt-8 aspect-[3/2] w-full rounded-media object-cover"
        />

        {r && (
          <div className="mt-10 space-y-10">
            <section className="rounded-card bg-surface p-6 md:p-8">
              <h2 className="text-2xl font-semibold text-ink">Ingredients</h2>
              {figures.ingredients[0] && <Picture figure={figures.ingredients[0]} className="mt-4 max-w-sm" />}
              {r.ingredients.map((g, i) => (
                <div key={i} className="mt-5">
                  {g.group && <h3 className="font-semibold text-ink">{g.group}</h3>}
                  <ul className="mt-2 list-disc space-y-1.5 pl-6 leading-relaxed text-ink marker:text-yellow-deep">
                    {g.items.map((it, j) => (
                      <li key={j}>{it}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
            <section>
              <h2 className="text-2xl font-semibold text-ink">Method</h2>
              <ol className="mt-4 list-decimal space-y-4 pl-6 text-lg leading-relaxed text-ink marker:font-semibold">
                {r.steps.map((s, i) => (
                  <li key={i} id={`step-${i + 1}`}>
                    {s}
                    {figures.steps[i] && <Picture figure={figures.steps[i]} className="mt-3 max-w-sm" />}
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}

        <div className="mt-10">
          <LibraryBody blocks={page.body} figures={figures.blocks} />
          {figures.rest.map((f) => (
            <Picture key={f.src} figure={f} className="mt-6" />
          ))}
        </div>

        {page.faq.length > 0 && (
          <section className="mt-14">
            <h2 className="text-3xl font-semibold text-ink">Questions people ask</h2>
            <div className="mt-6 space-y-6">
              {page.faq.map((f, i) => (
                <div key={i}>
                  <h3 className="text-lg font-semibold text-ink">{f.q}</h3>
                  <p className="mt-2 leading-relaxed text-ink">
                    <RichText text={f.a} />
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {sources.length > 0 && (
          <section className="mt-14">
            <h2 className="text-xl font-semibold text-ink">Sources</h2>
            <ul className="mt-4 space-y-2 text-sm text-ink-muted">
              {sources.map((s) => (
                <li key={s.url}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="underline-offset-2 hover:underline">
                    {s.publisher}: {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="mt-8 text-sm leading-relaxed text-ink-muted">
          General information about food and kitchen practice, not medical advice. For a health
          concern, ask a doctor or a registered dietitian.
        </p>

        <ProductCallout product={topic.product} title="From our shelf" />
        <PageList title="Read next" pages={related} />
        <PageList title="From our mustard oil and atta kitchen" pages={lead} />

        <nav aria-label="More in this topic" className="mt-14 flex flex-col gap-4 sm:flex-row sm:justify-between">
          {prev && (
            <Link href={pagePath(prev)} className="max-w-xs text-ink underline-offset-2 hover:underline">
              <span className="block text-sm text-ink-muted">Previous</span>
              {prev.title}
            </Link>
          )}
          {next && (
            <Link href={pagePath(next)} className="max-w-xs text-ink underline-offset-2 hover:underline sm:ml-auto sm:text-right">
              <span className="block text-sm text-ink-muted">Next</span>
              {next.title}
            </Link>
          )}
        </nav>
      </article>
    </>
  );
}
