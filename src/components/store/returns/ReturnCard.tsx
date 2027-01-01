import Link from 'next/link';
import { Check, ChevronRight, PackageOpen } from 'lucide-react';
import { RETURN_STATUS } from '@/lib/store/return-rules';
import { returnHeadline, returnSteps } from '@/lib/store/return-progress';
import { formatDate } from '@/lib/format';
import { Pill } from '@/components/store/ui/Notice';
import type { ReturnView } from '@/lib/store/types';

/** One request in the list: what it is, how far it has got, and what happens next. */
export default function ReturnCard({ item, picture }: { item: ReturnView; picture?: string }) {
  const status = RETURN_STATUS[item.status] ?? { label: item.status, tone: 'neutral' as const, help: '' };
  const steps = returnSteps(item.kind, item.status);
  return (
    <Link
      href={`/store/returns/${encodeURIComponent(item.code)}/`}
      className="group block rounded-card bg-white p-4 transition hover:shadow-[0_12px_32px_-20px_rgba(28,26,20,0.45)] sm:p-6"
    >
      <div className="flex gap-4 sm:gap-6">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-surface sm:h-28 sm:w-28">
          {picture ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={picture} alt="" width={112} height={112} loading="lazy" className="h-full w-full object-cover" />
          ) : (
            <PackageOpen className="m-auto mt-6 h-8 w-8 text-ink-muted sm:mt-10" strokeWidth={1.5} aria-hidden="true" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Pill tone={status.tone}>{status.label}</Pill>
            <span className="text-note text-ink-muted">{formatDate(item.created_at)}</span>
          </div>
          <h2 className="mt-2 break-words text-[1.0625rem] leading-snug sm:text-title">{returnHeadline(item)}</h2>
          <p className="mt-1 text-note text-ink-muted">
            {item.code} · order {item.order_code}
          </p>
        </div>
        <ChevronRight
          className="hidden h-6 w-6 shrink-0 self-center text-ink-muted transition group-hover:translate-x-1 sm:block"
          aria-hidden="true"
        />
      </div>

      {steps && (
        <ol className="mt-5 grid grid-cols-4" aria-label="Progress">
          {steps.map((s, i) => (
            <li key={s.label} className="relative flex flex-col items-center text-center" aria-current={s.now ? 'step' : undefined}>
              {i > 0 && (
                <span
                  className={`absolute right-1/2 top-3 h-1 w-full -translate-y-1/2 ${s.done || s.now ? 'bg-forest' : 'bg-line'}`}
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative flex h-6 w-6 items-center justify-center rounded-full border-2 ${
                  s.done
                    ? 'border-forest bg-forest text-paper'
                    : s.now
                      ? 'border-yellow-deep bg-yellow'
                      : 'border-line bg-white'
                }`}
              >
                {s.done && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />}
              </span>
              <span className={`mt-2 text-[0.8125rem] leading-tight ${s.done ? 'font-semibold text-ink' : 'text-ink-muted'}`}>
                {s.label}
              </span>
            </li>
          ))}
        </ol>
      )}
      {status.help && <p className="mt-4 rounded-2xl bg-surface px-4 py-3 text-note text-ink">{status.help}</p>}
    </Link>
  );
}
