import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import JsonLd from '@/components/seo/JsonLd';
import PageList from '@/components/library/PageList';
import ProductCallout from '@/components/library/ProductCallout';
import { posts } from '@/content/blog/posts';
import { pagePath, releasedPages, sections } from '@/lib/library';
import { getTopic, topics } from '@/lib/library/topics';
import type { Section } from '@/lib/library/types';
import { breadcrumbSchema } from '@/lib/schema';
import { SITE_URL } from '@/lib/site';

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

  return (
    <>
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
      <SiteHeader forceSolid />
      <main id="main" className="min-h-dvh bg-paper pt-32 md:pt-40">
        <div className="mx-auto max-w-4xl px-5 pb-28 md:px-10">
          <Link href="/topics/" className="text-sm font-semibold text-yellow-ink hover:underline">
            All topics
          </Link>
          <h1 className="t-headline mt-4 font-semibold text-ink">{t.title}</h1>
          <p className="t-lead mt-5 max-w-measure">{t.intro}</p>
          {sections.map((s) => (
            <PageList key={s} title={HEADINGS[s]} pages={pages.filter((p) => p.section === s)} />
          ))}
          {journal.length > 0 && (
            <section className="mt-14">
              <h2 className="text-2xl font-semibold text-ink">From the journal</h2>
              <ul className="mt-5 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                {journal.map((p) => (
                  <li key={p.slug}>
                    <Link href={`/journal/${p.slug}/`} className="text-ink underline-offset-2 hover:underline">
                      {p.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <ProductCallout product={t.product} title="From our shelf" />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
