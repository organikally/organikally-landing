/** "What is it about?" as paintings to tap. */
export default function TopicTiles({
  topics,
  chosen,
  onPick,
}: {
  topics: readonly { key: string; label: string; art: string }[];
  chosen: string;
  onPick: (key: string) => void;
}) {
  // A single tile left on the last row of a phone is stretched across it.
  const lone = topics.length % 3 === 1;
  return (
    <div className={`grid grid-cols-3 gap-2 sm:gap-3 ${topics.length > 6 ? 'sm:grid-cols-4' : ''}`}>
      {topics.map((t, i) => {
        const on = chosen === t.key;
        const wide = lone && i === topics.length - 1;
        return (
          <button
            key={t.key}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(t.key)}
            className={`flex items-center rounded-2xl border-2 p-2 text-center transition active:scale-[0.98] sm:p-3 ${
              wide ? 'col-span-3 justify-center gap-3 sm:col-span-1 sm:flex-col sm:justify-start sm:gap-0' : 'flex-col'
            } ${on ? 'border-forest bg-market-pista/50' : 'border-line hover:border-ink/30'}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/media/help/${t.art}.webp`}
              alt=""
              width={128}
              height={128}
              className={wide ? 'h-14 w-14 sm:h-28 sm:w-28' : 'h-20 w-20 sm:h-28 sm:w-28'}
            />
            <span className="mt-1 text-note font-semibold text-ink sm:mt-2 sm:text-copy">{t.label}</span>
          </button>
        );
      })}
    </div>
  );
}
