import Link from 'next/link';
import type { Block } from '@/content/blog/types';
import { H2, H3, LINK_IN_TEXT, List, P, Questions, Table, stopsOf } from '@/components/read/Prose';

/** Pages of this site open here; anyone else's open in a new tab. */
function BodyLink({ href, label }: { href: string; label: string }) {
  const outside = href.startsWith('http');
  return (
    <Link
      href={href}
      {...(outside ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className={LINK_IN_TEXT}
    >
      {label}
    </Link>
  );
}

export const headingsOf = (blocks: Block[]) =>
  stopsOf(blocks.flatMap((b) => (b.type === 'h2' ? [b.text] : [])));

export default function PostBody({ blocks }: { blocks: Block[] }) {
  const ids = headingsOf(blocks);
  let h = -1;
  return (
    <div className="space-y-6 [&>:first-child]:pt-0">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h2':
            h += 1;
            return (
              <H2 key={i} id={ids[h]!.id}>
                {b.text}
              </H2>
            );
          case 'h3':
            return <H3 key={i}>{b.text}</H3>;
          case 'ul':
            return <List key={i} items={b.items} />;
          case 'quote':
            return (
              <blockquote
                key={i}
                className="py-4 text-pretty font-display text-[1.75rem] leading-10 text-forest"
              >
                {b.text}
              </blockquote>
            );
          case 'table':
            return <Table key={i} caption={b.caption} head={b.head} rows={b.rows} />;
          case 'faq':
            return <Questions key={i} items={b.items} />;
          case 'links':
            return (
              <div key={i} className="rounded-card bg-market-pista p-6">
                {b.heading && <p className="text-copy font-semibold text-ink">{b.heading}</p>}
                <ul className="mt-2">
                  {b.items.map((it) => (
                    <li key={it.href} className="py-1 text-copy">
                      <BodyLink href={it.href} label={it.label} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          default:
            return <P key={i}>{b.text}</P>;
        }
      })}
    </div>
  );
}
