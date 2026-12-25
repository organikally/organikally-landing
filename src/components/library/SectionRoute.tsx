import { notFound } from 'next/navigation';
import SiteHeader from '@/components/layout/SiteHeader';
import SiteFooter from '@/components/layout/SiteFooter';
import { getPage } from '@/lib/library';
import type { Section } from '@/lib/library/types';
import LibraryArticle from './LibraryArticle';

export default function SectionRoute({ section, slug }: { section: Section; slug: string }) {
  const page = getPage(section, slug);
  if (!page) notFound();
  return (
    <>
      <SiteHeader forceSolid />
      <main id="main" className="min-h-dvh bg-paper pt-32 md:pt-40">
        <LibraryArticle page={page} />
      </main>
      <SiteFooter />
    </>
  );
}
