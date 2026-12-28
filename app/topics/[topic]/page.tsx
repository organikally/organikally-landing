import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import JsonLd from '@/components/seo/JsonLd';
import PageList, { ReadLinks } from '@/components/library/PageList';
import TopicShelf from '@/components/library/TopicShelf';
import StoryShell from '@/components/story/StoryShell';
import { posts } from '@/content/blog/posts';
import { photoOfPost } from '@/lib/journal';
import { pagePath, releasedPages, sections } from '@/lib/library';
import { topicLook } from '@/lib/library/look';
import { getTopic, topics } from '@/lib/library/topics';
import type { Section } from '@/lib/library/types';
import { breadcrumbSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';
import { KHAPLI_PATH } from '@/lib/store/khapli';

export const revalidate = 3600;

const HEADINGS: Record<Section, string> = {
  guides: 'Guides',
  answers: 'Quick answers',
  compare: 'Comparisons',
  benefits: 'Uses and benefits',
  research: 'What the research says',
  recipes: 'Recipes',
};

type Props = { params: Promise<{ topic: string }> };

export const generateStaticParams = () => topics.map((t) => ({ topic: t.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const t = getTopic((await params).topic);
  if (!t) return {};
  return {
    title: t.title,
    description: t.description,
    alternates: { canonical: `/topics/${t.slug}/` },
    openGraph: { type: 'website', title: t.title, description: t.description },
  };
}

export default async function TopicPage({ params }: Props) {
  const t = getTopic((await params).topic);
  if (!t) notFound();
  const pages = releasedPages(t.slug);
  const journal = t.slug === 'mustard-oil' ? posts.filter((p) => p.tags.join(' ').toLowerCase().includes('mustard')) : [];

  const { art, panel } = topicLook(t.slug);

  return (
    <StoryShell>
      <JsonLd
        data={[
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Guides', path: '/topics/' },
            { name: t.name, path: `/topics/${t.slug}/` },
          ]),
          {
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            name: t.title,
            description: t.description,
            url: `${SITE_URL}/topics/${t.slug}/`,
            hasPart: pages.slice(0, 100).map((p) => ({
              '@type': 'WebPage',
              name: p.title,
              url: `${SITE_URL}${pagePath(p)}`,
            })),
          },
        ]}
      />
      <header
        className={`flex items-center gap-6 overflow-hidden rounded-[32px] p-6 md:p-12 lg:rounded-[40px] ${panel}`}
      >
        <div className="min-w-0 flex-1">
          <Link
            href="/topics/"
            className="inline-block py-2 text-copy font-semibold text-ink underline underline-offset-4"
          >
            All guides
          </Link>
          <h1 className="mt-2 max-w-2xl text-head">{t.title}</h1>
          <p className="mt-6 max-w-xl text-pretty text-copy text-ink md:text-lead">{t.intro}</p>
          {t.slug === 'atta' && (
            <p className="mt-4 text-copy text-ink">
              Shopping for emmer flour? See{' '}
              <Link href={KHAPLI_PATH} className="font-semibold underline underline-offset-4">
                khapli atta
              </Link>
              .
            </p>
          )}
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={art}
          alt=""
          width={340}
          height={320}
          className="hidden h-64 w-auto shrink-0 object-contain md:block lg:h-72"
        />
      </header>
      {sections.map((s) => (
        <PageList key={s} title={HEADINGS[s]} pages={pages.filter((p) => p.section === s)} />
      ))}
      <ReadLinks
        title="From the journal"
        links={journal.map((p) => ({
          href: `/journal/${p.slug}/`,
          title: p.title,
          image: photoOfPost(p).small,
        }))}
      />
      <TopicShelf topic={t.slug} />
    </StoryShell>
  );
}
