import Link from 'next/link';

const STOPS = [
  { name: 'Khet', note: 'Mustard, wheat, dal and cane, each in its season.', link: { href: '/farmers/', label: 'See the farmer’s year' } },
  { name: 'Ghani aur chakki', note: 'Pressed, ground, boiled or split. Not refined.', link: { href: '/process/', label: 'See how it is made' } },
  { name: 'Faridabad', note: 'Packed here, with the date and batch on every pack.', link: { href: '/process/#pack', label: 'Read the pack' } },
  { name: 'Aapki rasoi', note: 'And the rest is your cooking.', link: { href: '/recipes/', label: 'Find a recipe' } },
];

/** One long drawing from the field to the kitchen. On a phone it slides sideways with its captions. */
export default function Journey() {
  return (
    <div
      className="no-scrollbar -mx-5 snap-x snap-proximity overflow-x-auto px-5 md:mx-0 md:px-0"
      tabIndex={0}
      role="group"
      aria-label="From the field to your kitchen"
    >
      <div className="w-[62rem] md:w-auto">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/media/story/journey.webp"
          alt="One long drawing: a mustard field, a courtyard with a ghani and chakki, a packing table, and a family kitchen"
          width={1914}
          height={822}
          loading="lazy"
          className="aspect-[1914/822] w-full rounded-card object-cover lg:rounded-[40px]"
        />
        <ol className="mt-6 grid grid-cols-4 gap-6">
          {STOPS.map((s) => (
            <li key={s.name} className="snap-start scroll-ml-5">
              <h3 className="text-title">{s.name}</h3>
              <p className="mt-2 text-pretty text-copy text-ink">{s.note}</p>
              <Link
                href={s.link.href}
                className="mt-1 inline-block py-2 text-copy font-semibold text-forest underline underline-offset-4 hover:text-ink"
              >
                {s.link.label}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
