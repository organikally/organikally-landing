import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export default function SeeAll({ href, label = 'See all' }: { href: string; label?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-forest px-6 text-copy font-semibold text-paper transition hover:bg-forest-deep"
    >
      {label}
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}
