import { rupees } from '@/components/market/money';
import ClubSeal from './ClubSeal';

/** The Club price on a pack: always the same maroon tag with the sparrow, wherever a price stands. */
export default function ClubPrice({ paise, size = 'sm' }: { paise: number; size?: 'sm' | 'lg' }) {
  const big = size === 'lg';
  return (
    <span
      className={`tnum inline-flex items-center whitespace-nowrap rounded-full bg-market-rajma text-paper ${big ? 'gap-2 p-1 pr-4 text-copy' : 'gap-1.5 p-0.5 pr-3 text-note'}`}
    >
      <ClubSeal className={big ? 'h-8 w-8' : 'h-6 w-6'} />
      <span>
        <b className="font-semibold text-market-haldi">{rupees(paise)}</b> Club
        <span className="max-[420px]:sr-only"> price</span>
      </span>
    </span>
  );
}

/** "Club savings" in a bill. */
export function ClubLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 text-market-rajma">
      <ClubSeal className="h-6 w-6" />
      {children}
    </span>
  );
}
