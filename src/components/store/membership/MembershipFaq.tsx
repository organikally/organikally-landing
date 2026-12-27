import { Plus } from 'lucide-react';
import { CARD } from '@/components/store/ui/styles';

export type MembershipFaqItem = { q: string; a: string };

/** Questions and answers. Plain browser fold-outs, so they open without any script. */
export default function MembershipFaq({ items }: { items: MembershipFaqItem[] }) {
  return (
    <section aria-labelledby="club-questions" className={CARD}>
      <h2 id="club-questions" className="text-title">
        Questions
      </h2>
      <div className="mt-4 divide-y divide-line">
        {items.map((item) => (
          <details key={item.q} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-copy font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {item.q}
              <Plus
                className="h-5 w-5 shrink-0 text-market-rajma transition-transform duration-300 group-open:rotate-45"
                aria-hidden="true"
              />
            </summary>
            <p className="max-w-2xl pb-6 text-copy text-ink">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
