import Link from 'next/link';
import type { ReactNode } from 'react';
import { isLinkable } from '@/lib/library';

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;

/** Renders `[anchor](/path/)` inside page copy; unreleased targets stay plain text. */
export default function RichText({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(LINK)) {
    const [whole, label, href] = m;
    out.push(text.slice(last, m.index));
    out.push(
      isLinkable(href!) ? (
        <Link
          key={m.index}
          href={href!}
          className="font-semibold text-yellow-ink underline-offset-2 hover:underline"
        >
          {label}
        </Link>
      ) : (
        label
      ),
    );
    last = m.index + whole.length;
  }
  out.push(text.slice(last));
  return <>{out}</>;
}

export const plainText = (text: string) => text.replace(LINK, '$1');
