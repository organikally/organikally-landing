import AiLine from '@/components/ui/AiLine';

type Side = { src: string; name: string; note: string };

/** Two photos next to each other, to compare with your own eyes. */
export default function Pair({ sides }: { sides: readonly [Side, Side] }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:gap-8">
        {sides.map((s) => (
          <figure key={s.src}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={s.src}
              alt=""
              width={640}
              height={480}
              loading="lazy"
              className="aspect-square w-full rounded-card object-cover md:aspect-[4/3]"
            />
            <figcaption className="mt-3">
              <span className="block text-lead font-semibold text-ink">{s.name}</span>
              <span className="block text-copy text-ink">{s.note}</span>
            </figcaption>
          </figure>
        ))}
      </div>
      <AiLine className="mt-4" />
    </>
  );
}
