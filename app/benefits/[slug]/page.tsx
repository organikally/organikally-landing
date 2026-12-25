import SectionRoute from '@/components/library/SectionRoute';
import { libraryMetadata, libraryParams } from '@/lib/library/meta';

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export const generateStaticParams = () => libraryParams('benefits');

export async function generateMetadata({ params }: Props) {
  return libraryMetadata('benefits', (await params).slug);
}

export default async function Page({ params }: Props) {
  return <SectionRoute section="benefits" slug={(await params).slug} />;
}
