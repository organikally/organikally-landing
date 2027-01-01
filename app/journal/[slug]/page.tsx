import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PostBody, { headingsOf } from '@/components/blog/PostBody';
import KeepReading from '@/components/library/KeepReading';
import { ReadLinks } from '@/components/library/PageList';
import TopicShelf from '@/components/library/TopicShelf';
import PageVideo from '@/components/read/PageVideo';
import ReadingPage, { SourceNote } from '@/components/read/ReadingPage';
import JsonLd from '@/components/seo/JsonLd';
import { posts, getPost } from '@/content/blog/posts';
import { formatDate } from '@/lib/format';
import { photoOfPost } from '@/lib/journal';
import { relatedPosts } from '@/lib/related-posts';
import { topicFor } from '@/lib/library/topicFor';
import { articleSchema, breadcrumbSchema, faqPageSchema } from '@/lib/schema';
import { videoFor, videoSchema } from '@/lib/videos';

export const revalidate = 3600;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: post.seoTitle ?? post.title,
    description: post.seoDescription ?? post.excerpt,
    alternates: { canonical: `/journal/${post.slug}/` },
    openGraph: {
      type: 'article',
      title: post.seoTitle ?? post.title,
      description: post.seoDescription ?? post.excerpt,
      publishedTime: post.date,
      images: [{ url: photoOfPost(post).jpg, width: 1200, height: 800, alt: photoOfPost(post).alt }],
    },
  };
}

export default async function JournalPost({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  // Per-post FAQPage from any `faq` blocks (entity/AEO signal; mirrors visible text).
  const faqItems = post.body.flatMap((b) => (b.type === 'faq' ? b.items : []));
  const photo = photoOfPost(post);
  const video = videoFor(`/journal/${post.slug}/`);
  const topic = topicFor(`${post.title} ${post.tags.join(' ')}`);

  return (
    <>
      <JsonLd
        data={[
          articleSchema(post),
          breadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Journal', path: '/journal/' },
            { name: post.title, path: `/journal/${post.slug}/` },
          ]),
          ...(faqItems.length ? [faqPageSchema(faqItems)] : []),
          ...(video ? [videoSchema(video)] : []),
        ]}
      />
      <ReadingPage
        crumbs={[{ href: '/journal/', label: 'Journal' }]}
        title={post.title}
        meta={`${post.author}, ${formatDate(post.updated ?? post.date)}. ${post.readingMinutes} minute read`}
        lead={post.excerpt}
        picture={
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photo.src}
            srcSet={`${photo.small} 640w, ${photo.src} 1200w`}
            sizes="(min-width: 1024px) 460px, 100vw"
            alt={photo.alt}
            width={1200}
            height={800}
            fetchPriority="high"
            className="aspect-[3/2] w-full rounded-card object-cover lg:aspect-[5/4]"
          />
        }
        stops={headingsOf(post.body)}
        after={
          <>
            <ReadLinks
              title="More from the journal"
              links={relatedPosts(posts, post.slug).map((p) => ({
                href: `/journal/${p.slug}/`,
                title: p.title,
                image: photoOfPost(p).small,
              }))}
            />
            <TopicShelf topic={topic} />
            <KeepReading topic={topic} about={post.title} />
          </>
        }
      >
        {video && <PageVideo video={video} />}
        <PostBody blocks={post.body} />
        <SourceNote sources={post.sources ?? []} />
      </ReadingPage>
    </>
  );
}
