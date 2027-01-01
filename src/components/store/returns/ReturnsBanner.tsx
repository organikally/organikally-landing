import Link from 'next/link';
import { BTN_PRIMARY } from '@/components/store/ui/styles';

const ART = '/media/help';

/** The painted top of the returns page: what to do, how long there is, and what happens. */
export default function ReturnsBanner({ window }: { window: string }) {
  const steps = [
    { art: 'step-photo', title: 'Take a photo', text: 'Of the pack and its packing' },
    { art: 'step-check', title: 'We check it', text: 'And tell you the answer here' },
    { art: 'step-money', title: 'Money back', text: 'Or the same pack again' },
  ];
  return (
    <section aria-label="How returns work" className="overflow-hidden rounded-card bg-white">
      <div className="relative bg-[#f5f4ec]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`${ART}/returns-banner.webp`}
          alt="A parcel with a cracked oil bottle, being photographed on a phone"
          width={1400}
          height={933}
          fetchPriority="high"
          className="aspect-[3/2] w-full object-cover object-right md:absolute md:bottom-0 md:right-0 md:aspect-auto md:h-full md:w-[66%] md:object-[right_62%]"
        />
        {/* The painting fades into its own cream so the words never sit on the parcel. */}
        <div
          className="absolute inset-y-0 left-[34%] hidden w-[16%] bg-gradient-to-r from-[#f5f4ec] to-transparent md:block"
          aria-hidden="true"
        />
        <div className="relative px-5 pb-6 pt-4 md:flex md:min-h-[340px] md:w-[46%] md:flex-col md:justify-center md:px-8 md:py-8">
          <h2 className="text-title md:text-[2rem] md:leading-tight">Something not right with your order?</h2>
          <p className="mt-3 text-copy text-ink">
            Damaged, leaking or the wrong pack: tell us within {window} of delivery.
          </p>
          <div className="mt-5">
            <Link href="/store/orders/" className={`${BTN_PRIMARY} w-full sm:w-auto`}>
              Choose the order
            </Link>
          </div>
        </div>
      </div>
      <ol className="grid grid-cols-3 gap-2 p-4 sm:gap-4 sm:p-6">
        {steps.map((s, i) => (
          <li key={s.art} className="flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`${ART}/${s.art}.webp`}
              alt=""
              width={360}
              height={360}
              loading="lazy"
              className="h-24 w-24 sm:h-32 sm:w-32"
            />
            <span className="mt-2 text-note font-semibold text-ink sm:text-copy">
              {i + 1}. {s.title}
            </span>
            <span className="mt-1 text-[0.8125rem] leading-snug text-ink-muted sm:text-note">{s.text}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}
