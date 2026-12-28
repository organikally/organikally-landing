import type { Metadata } from 'next';
import Link from 'next/link';
import JsonLd from '@/components/seo/JsonLd';
import StoryShell, { StoryTitle } from '@/components/story/StoryShell';
import { releasedPages } from '@/lib/library';
import { topicLook } from '@/lib/library/look';
import { topics } from '@/lib/library/topics';
import { breadcrumbSchema } from '@/lib/schema';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Kitchen guides by topic',
  description:
    'Guides, comparisons, research notes and recipes on mustard oil, atta, makhana, dals, sweeteners, pickles and spices from the Organikally kitchen.',
  alternates: { canonical: '/topics/' },
};

export default function TopicsPage() {
  const live = releasedPages();
  return (
    <StoryShell>
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Guides', path: '/topics/' }])} />
      <StoryTitle title="Kitchen guides">
        Pick what is in your hand. We will tell you how to choose it, keep it and cook it.
      </StoryTitle>
      <ul className="grid gap-4 md:grid-cols-2 md:gap-6">
        {topics.map((t) => {
          const n = live.filter((e) => e.topic === t.slug).length;
          const { art, panel } = topicLook(t.slug);
          return (
            <li key={t.slug}>
              <Link
                href={`/topics/${t.slug}/`}
                className={`group flex h-full items-center gap-4 rounded-card p-6 md:gap-8 md:p-8 ${panel}`}
              >
                <span className="min-w-0 flex-1">
                  <h2 className="text-title underline-offset-4 group-hover:underline md:text-[2rem] md:!leading-10">
                    {t.name}
                  </h2>
                  <span className="mt-3 block text-pretty text-copy text-ink">{t.intro}</span>
                  {n > 0 && <span className="tnum mt-3 block text-copy font-semibold text-ink">{n} guides</span>}
                </span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={art}
                  alt=""
                  width={200}
                  height={180}
                  className="h-24 w-24 shrink-0 object-contain transition-transform duration-300 ease-brand group-hover:-translate-y-1 md:h-40 md:w-44"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </StoryShell>
  );
}
