import Link from 'next/link';
import { madeHref, type Tool } from '@/lib/story/made';

/** Where each tool stands in the courtyard drawing, in percent of the picture. */
const TOOLS: { id: Tool; name: string; makes: string; x: number; y: number }[] = [
  { id: 'ghani', name: 'Ghani', makes: 'oil', x: 14, y: 82 },
  { id: 'chakki', name: 'Chakki', makes: 'atta', x: 38, y: 82 },
  { id: 'kadhai', name: 'Kadhai', makes: 'gur', x: 61, y: 82 },
  { id: 'soop', name: 'Soop', makes: 'dal', x: 85, y: 82 },
];

/** One courtyard with the four tools. Each name goes to its own page. */
export default function Yard() {
  return (
    <div className="relative">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/story/yard.webp"
        srcSet="/media/story/yard-800.webp 800w, /media/story/yard.webp 1536w"
        sizes="(min-width: 1200px) 1120px, 100vw"
        alt="A village courtyard with a wooden ghani, a stone chakki, an iron kadhai on a wood fire and a soop of dal"
        width={1536}
        height={1024}
        fetchPriority="high"
        className="aspect-[3/2] w-full rounded-card object-cover lg:rounded-[40px]"
      />
      <ul className="mt-4 grid grid-cols-2 gap-2 md:mt-0">
        {TOOLS.map((t) => (
          <li
            key={t.id}
            className="md:absolute md:-translate-x-1/2 md:-translate-y-1/2"
            style={{ left: `${t.x}%`, top: `${t.y}%` }}
          >
            <Link
              href={madeHref(t.id)}
              className="flex min-h-12 items-center justify-center gap-1 rounded-full bg-white px-6 text-copy text-ink shadow-md transition hover:bg-yellow"
            >
              <b className="font-semibold">{t.name}</b> for {t.makes}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
