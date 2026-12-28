import { H2, H3, List, P, Table, Tip, stopsOf } from '@/components/read/Prose';
import type { Figure } from '@/lib/library/media';
import type { LibraryBlock } from '@/lib/library/types';
import Picture from './Picture';
import RichText from './RichText';

type Props = { blocks: LibraryBlock[]; figures?: Record<number, Figure> };

export const headingsOf = (blocks: LibraryBlock[]) =>
  stopsOf(blocks.flatMap((b) => (b.type === 'h2' ? [b.text] : [])));

export default function LibraryBody({ blocks, figures = {} }: Props) {
  const ids = headingsOf(blocks);
  let h = -1;
  return (
    <div className="space-y-6 [&>:first-child_h2]:pt-0">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h2':
            h += 1;
            return (
              <div key={i} className="space-y-6">
                <H2 id={ids[h]!.id}>{b.text}</H2>
                {figures[i] && <Picture figure={figures[i]} />}
              </div>
            );
          case 'h3':
            return <H3 key={i}>{b.text}</H3>;
          case 'ul':
          case 'ol':
            return (
              <List
                key={i}
                ordered={b.type === 'ol'}
                items={b.items.map((it, j) => (
                  <RichText key={j} text={it} />
                ))}
              />
            );
          case 'table':
            return (
              <Table
                key={i}
                caption={b.caption}
                head={b.head}
                rows={b.rows.map((r) => r.map((c, k) => <RichText key={k} text={c} />))}
              />
            );
          case 'tip':
            return (
              <Tip key={i}>
                <RichText text={b.text} />
              </Tip>
            );
          default:
            return (
              <P key={i}>
                <RichText text={b.text} />
              </P>
            );
        }
      })}
    </div>
  );
}
