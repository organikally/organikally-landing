type Part = { name: string; x: number; y: number };

const TAG =
  'absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white px-3 py-1 text-note font-semibold text-ink shadow-sm md:px-4 md:py-2 md:text-copy';

function Kernel({
  art,
  label,
  note,
  parts,
}: {
  art: string;
  label: string;
  note: string;
  parts: readonly Part[];
}) {
  return (
    <figure className="text-center">
      <div className="relative mx-auto w-fit">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/media/story/${art}.webp`}
          alt=""
          width={442}
          height={940}
          loading="lazy"
          className="h-72 w-auto md:h-[26rem]"
        />
        {parts.map((p) => (
          <span key={p.name} className={TAG} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
            {p.name}
          </span>
        ))}
      </div>
      <figcaption className="mt-6">
        <span className="block text-title text-ink">{label}</span>
        <span className="mt-1 block text-pretty text-copy text-ink">{note}</span>
      </figcaption>
    </figure>
  );
}

/** One wheat grain cut open: chakki atta keeps all three parts, maida keeps the middle. */
export default function Grain() {
  return (
    <div className="grid grid-cols-2 gap-4 md:gap-8">
      <Kernel
        art="grain-whole"
        label="Chakki atta"
        note="The whole grain"
        parts={[
          { name: 'Bran', x: 10, y: 24 },
          { name: 'Middle', x: 50, y: 46 },
          { name: 'Germ', x: 62, y: 84 },
        ]}
      />
      <Kernel
        art="grain-white"
        label="Maida"
        note="Bran and germ taken out"
        parts={[{ name: 'Middle', x: 50, y: 46 }]}
      />
    </div>
  );
}
