import ClubSeal from './ClubSeal';

/** The membership card. Visitors see it waiting for their name; members see their own. */
export default function ClubCard({
  name,
  note,
  className = '',
}: {
  name: string;
  /** The last line, such as the day it runs until. */
  note: string;
  className?: string;
}) {
  return (
    <div
      className={`relative flex aspect-[8/5] w-full flex-col justify-between overflow-hidden rounded-[24px] bg-market-rajma p-4 text-paper shadow-lg max-[359px]:aspect-[4/3] sm:p-7 ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/media/home2/club/flying.webp"
        alt=""
        width={480}
        height={503}
        className="absolute bottom-[7%] right-[5%] h-[52%] w-auto"
      />
      <span className="relative flex items-center gap-3">
        <ClubSeal className="h-10 w-10 sm:h-14 sm:w-14" />
        <span className="whitespace-nowrap font-display text-lead text-market-haldi max-[359px]:text-copy sm:text-title">
          Organikally Club
        </span>
      </span>
      <span className="relative block max-w-[58%]">
        <span className="block break-words text-lead font-semibold !leading-6 sm:text-title">
          {name}
        </span>
        <span className="tnum block text-note sm:text-copy">{note}</span>
      </span>
    </div>
  );
}
