import type { Figure } from '@/lib/library/media';
import type { LibraryBlock } from '@/lib/library/types';
import Picture from './Picture';
import RichText from './RichText';

type Props = { blocks: LibraryBlock[]; figures?: Record<number, Figure> };

export default function LibraryBody({ blocks, figures = {} }: Props) {
  return (
    <div className="space-y-6">
      {blocks.map((b, i) => {
        switch (b.type) {
          case 'h2':
            return (
              <div key={i} className="space-y-6 pt-4">
                <h2 className="text-3xl font-semibold text-ink">{b.text}</h2>
                {figures[i] && <Picture figure={figures[i]} />}
              </div>
            );
          case 'h3':
            return (
              <h3 key={i} className="pt-2 text-2xl font-semibold text-ink">
                {b.text}
              </h3>
            );
          case 'ul':
          case 'ol': {
            const List = b.type;
            return (
              <List
                key={i}
                className={`space-y-2.5 pl-6 text-lg leading-relaxed text-ink marker:text-yellow-deep ${
                  b.type === 'ol' ? 'list-decimal' : 'list-disc'
                }`}
              >
                {b.items.map((it, j) => (
                  <li key={j}>
                    <RichText text={it} />
                  </li>
                ))}
              </List>
            );
          }
          case 'table':
            return (
              <div key={i} className="overflow-x-auto rounded-card border border-line bg-surface">
                <table className="w-full min-w-[30rem] text-left text-[0.95rem]">
                  {b.caption && (
                    <caption className="px-5 pt-4 text-left font-semibold text-ink">{b.caption}</caption>
                  )}
                  <thead>
                    <tr className="border-b border-line">
                      {b.head.map((h, j) => (
                        <th key={j} scope="col" className="px-5 py-3 font-semibold text-ink">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j} className="border-b border-line align-top last:border-0">
                        {r.map((c, k) => (
                          <td key={k} className="px-5 py-3 text-ink">
                            <RichText text={c} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'tip':
            return (
              <p key={i} className="rounded-card bg-surface p-6 text-lg leading-relaxed text-ink">
                <RichText text={b.text} />
              </p>
            );
          default:
            return (
              <p key={i} className="text-lg leading-relaxed text-ink">
                <RichText text={b.text} />
              </p>
            );
        }
      })}
    </div>
  );
}
