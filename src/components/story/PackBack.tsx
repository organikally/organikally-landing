import { photoOf } from '@/components/market/data';

/** What our labels print on the back, and what each line is for. */
export default function PackBack({ licence }: { licence: string | null }) {
  const lines = [
    { print: 'Packed on', means: 'The day it was filled. The nearer, the fresher.' },
    { print: 'Use by', means: 'Finish it before this day.' },
    { print: 'Batch no.', means: 'Send us this number if anything seems wrong.' },
    {
      print: licence ? `FSSAI Lic. No. ${licence}` : 'FSSAI Lic. No.',
      means: 'Our licence from India’s food safety authority.',
    },
  ];
  return (
    <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[5fr_7fr] lg:gap-12">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoOf('organic-toor-arhar-dal-1kg', '')}
        alt="A one kilo pouch of Organikally toor dal"
        width={640}
        height={640}
        loading="lazy"
        className="aspect-square w-full rounded-card object-cover"
      />
      <dl className="space-y-3">
        {lines.map((l) => (
          <div
            key={l.print}
            className="grid gap-x-6 gap-y-1 rounded-2xl bg-white p-4 md:grid-cols-[13rem_1fr] md:items-center md:p-6"
          >
            <dt className="tnum text-lead font-semibold !leading-7 text-ink">{l.print}</dt>
            <dd className="text-copy text-ink">{l.means}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
