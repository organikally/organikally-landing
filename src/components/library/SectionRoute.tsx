import { notFound } from 'next/navigation';
import { getPage } from '@/lib/library';
import type { Section } from '@/lib/library/types';
import LibraryArticle from './LibraryArticle';

export default function SectionRoute({ section, slug }: { section: Section; slug: string }) {
  const page = getPage(section, slug);
  if (!page) notFound();
  return <LibraryArticle page={page} />;
}
