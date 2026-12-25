import type { Metadata } from 'next';
import Link from 'next/link';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import JsonLd from '@/components/seo/JsonLd';
import { releasedPages } from '@/lib/library';
import { topics } from '@/lib/library/topics';
import { breadcrumbSchema } from '@/lib/schema';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Kitchen guides by topic',
  description:
    'Guides, comparisons, research notes and recipes on mustard oil, atta, makhana, dals, sweeteners, pickles and spices from the Organikaly kitchen.',
  alternates: { canonical: '/topics/' },
};

export default function TopicsPage() {
  const live = releasedPages();
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Guides', path: '/topics/' }])} />
      <SiteHeader forceSolid />
      <main id="main" className="min-h-dvh bg-paper pt-32 md:pt-40">
        <div className="mx-auto max-w-container px-5 pb-28 md:px-10">
          <h1 className="t-headline max-w-2xl font-semibold text-ink">Guides by topic</h1>
          <ul className="mt-12 grid gap-6 md:grid-cols-2">
            {topics.map((t) => {
              const n = live.filter((e) => e.topic === t.slug).length;
              return (
                <li key={t.slug}>
                  <Link href={`/topics/${t.slug}/`} className="block h-full rounded-card bg-surface p-6 md:p-8">
                    <h2 className="text-2xl font-semibold text-ink">{t.name}</h2>
                    <p className="mt-3 leading-relaxed text-ink-muted">{t.intro}</p>
                    {n > 0 && <p className="tnum mt-4 text-sm font-semibold text-forest">{n} pages</p>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
