export type Step = { art: string; name: string; note: string };

/** Drawings in the order things happen, joined by a dotted path: down the page on a phone, across on a desktop. */
export default function Steps({ steps, onDark = false }: { steps: readonly Step[]; onDark?: boolean }) {
  const text = onDark ? 'text-paper' : 'text-ink';
  return (
    <ol className="grid grid-cols-1 md:auto-cols-fr md:grid-flow-col md:gap-6">
      {steps.map((s, i) => (
        <li
          key={s.art}
          className="relative grid grid-cols-[7rem_1fr] items-center gap-x-6 pb-8 last:pb-0 md:block md:pb-0 md:text-center"
        >
          {i < steps.length - 1 && (
            <span
              aria-hidden="true"
              className={`absolute left-14 top-1/2 h-full border-l-[3px] border-dotted md:left-1/2 md:top-20 md:h-auto md:w-[calc(100%+1.5rem)] md:border-l-0 md:border-t-[3px] lg:top-24 ${
                onDark ? 'border-paper/50' : 'border-forest/50'
              }`}
            />
          )}
          <span
            className={`relative flex h-28 w-28 items-center justify-center rounded-full md:mx-auto md:h-40 md:w-40 lg:h-48 lg:w-48 ${
              onDark ? 'bg-paper' : 'bg-white'
            }`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/media/story/${s.art}.webp`}
              alt=""
              width={320}
              height={320}
              loading="lazy"
              className="h-[72%] w-[72%] object-contain"
            />
          </span>
          <span className={`block md:mt-4 ${text}`}>
            <span className="block text-lead font-semibold">{s.name}</span>
            <span className="mt-1 block text-pretty text-copy">{s.note}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
