import Link from 'next/link';
import { LINK_IN_TEXT } from '@/components/read/Prose';
import { KHAPLI_PATH } from '@/lib/store/khapli';

/** For pages that talk about khapli: the way to the packs and prices. */
export default function KhapliBuyLine({ className = '' }: { className?: string }) {
  return (
    <p className={`rounded-card bg-market-wheat px-6 py-4 text-copy text-ink ${className}`}>
      Buying a pack? Compare sizes and price per kg of{' '}
      <Link href={KHAPLI_PATH} className={LINK_IN_TEXT}>
        khapli atta
      </Link>
      .
    </p>
  );
}
