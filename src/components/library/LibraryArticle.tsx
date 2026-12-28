import JsonLd from '@/components/seo/JsonLd';
import KhapliBuyLine from '@/components/store/KhapliBuyLine';
import PageVideo from '@/components/read/PageVideo';
import { Questions } from '@/components/read/Prose';
import ReadingPage, { SourceNote } from '@/components/read/ReadingPage';
import { formatDate } from '@/lib/format';
import { getEntry, getSources, neighbours, pagePath, relatedPages, releasedPages, scoreAgainst } from '@/lib/library';
import { coverMedia, pageFigures } from '@/lib/library/media';
import { coverFor } from '@/lib/library/meta';
import { releaseDate } from '@/lib/library/release';
import { isKhapli } from '@/lib/store/khapli';
import { getTopic } from '@/lib/library/topics';
import type { LibraryPage, ManifestEntry } from '@/lib/library/types';
import { breadcrumbSchema, faqPageSchema, libraryArticleSchema } from '@/lib/schema';
import { videoFor, videoSchema } from '@/lib/videos';
import LibraryBody, { headingsOf } from './LibraryBody';
import PageList from './PageList';
import Picture from './Picture';
import RichText, { plainText } from './RichText';
import TopicShelf from './TopicShelf';

/** A guide, answer, comparison, benefit or research page. Recipes have their own page. */
export default function LibraryArticle({ page }: { page: LibraryPage }) {
  const topic = getTopic(page.topic)!;
  const published = releaseDate(getEntry(page.slug)!);
  const cover = coverFor(page);
  const photo = coverMedia(page.slug);
  const figures = pageFigures(page.slug);
  const video = videoFor(pagePath(page));
  const related = relatedPages(page);
  const { prev, next } = neighbours(page.slug, page.topic);
  const sources = getSources(page.sources);
  // The pages before and after this one join "Read next", so every page stays linked from two others.
  const seen = new Set([page.slug, ...related.map((r) => r.slug)]);
  const beside = [prev, next].filter((e): e is ManifestEntry => !!e && !seen.has(e.slug));
  const nextUp = [...beside, ...related].slice(0, Math.max(6, beside.length));
  const shown = new Set([page.slug, ...nextUp.map((r) => r.slug)]);
  // Every other topic also points back to the two lead products.
  const lead = ['mustard-oil', 'atta']
    .filter((t) => t !== page.topic)
    .flatMap((t) => scoreAgainst(page.title, releasedPages(t).filter((e) => !shown.has(e.slug)), 3))
    .slice(0, 3);
  const faq = page.faq.map((f) => ({ q: f.q, a: plainText(f.a) }));

  return (
    <>
      <JsonLd
        data={[
          libraryArticleSchema(page, [cover, ...figures.all.map((f) => f.src)], published),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: topic.name, path: `/topics/${topic.slug}/` },
            { name: page.title, path: pagePath(page) },
          ]),
          ...(faq.length ? [faqPageSchema(faq)] : []),
          ...(video ? [videoSchema(video)] : []),
        ]}
      />
      <ReadingPage
        crumbs={[
          { href: '/topics/', label: 'Guides' },
          { href: `/topics/${topic.slug}/`, label: topic.name },
        ]}
        title={page.title}
        meta={`The Organikally Kitchen, ${formatDate(published)}`}
        lead={<RichText text={page.intro} />}
        picture={
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cover}
            srcSet={photo ? `${photo.small} 640w, ${photo.src} 1200w` : undefined}
            sizes={photo ? '(min-width: 1024px) 460px, 100vw' : undefined}
            alt={photo?.alt ?? `${topic.name}: ${page.title}`}
            width={1200}
            height={800}
            fetchPriority="high"
            className="aspect-[3/2] w-full rounded-card object-cover lg:aspect-[5/4]"
          />
        }
        stops={headingsOf(page.body)}
        after={
          <>
            <TopicShelf topic={topic.slug} />
            <PageList title="Read next" pages={nextUp} />
            <PageList title="From our mustard oil and atta kitchen" pages={lead} />
          </>
        }
      >
        {video && <PageVideo video={video} />}
        {isKhapli(page.slug) && <KhapliBuyLine />}
        <LibraryBody blocks={page.body} figures={figures.blocks} />
        {figures.rest.map((f) => (
          <Picture key={f.src} figure={f} className="mt-6" />
        ))}
        <Questions
          title="Questions people ask"
          className="mt-12"
          items={page.faq.map((f) => ({ q: f.q, a: <RichText text={f.a} /> }))}
        />
        <SourceNote sources={sources.map((s) => ({ url: s.url, label: `${s.publisher}: ${s.title}` }))} />
      </ReadingPage>
    </>
  );
}
