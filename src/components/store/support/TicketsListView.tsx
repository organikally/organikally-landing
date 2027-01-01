'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Loader2 } from 'lucide-react';
import { errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import { TICKET_STATUS, emailRepliesReach } from '@/lib/store/return-rules';
import { formatDateTime } from '@/lib/format';
import { HELP_TOPICS, topicArt } from '@/lib/store/help-topics';
import { ErrorPanel, LoadingBlock, Notice, Pill } from '@/components/store/ui/Notice';
import AccountShell from '@/components/store/account/AccountShell';
import { BTN_SECONDARY } from '@/components/store/ui/styles';
import type { TicketSummary } from '@/lib/store/types';

const PAGE_SIZE = 20;

const ELSEWHERE = [
  { href: '/store/returns/', art: 'reason-fresh', title: 'Return or replace a pack', text: 'Send photos and follow your refund.' },
  { href: '/grievance/', art: 'help-postbox', title: 'Raise a complaint', text: 'If an answer has not settled it.' },
];

/** A painting; decorative, so the words beside it carry the meaning. */
function Art({ name, className }: { name: string; className: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`/media/help/${name}.webp`} alt="" width={360} height={360} className={className} />;
}

export default function TicketsListView() {
  const { customer } = useAuth();
  const [items, setItems] = useState<TicketSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moreError, setMoreError] = useState<string | null>(null);
  const seq = useRef(0);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    setLoading(true);
    setError(null);
    try {
      const res = await storeApi.tickets(1, PAGE_SIZE);
      if (mine !== seq.current) return;
      setItems(res.items);
      setTotal(res.total);
      setPage(1);
    } catch (e) {
      if (mine === seq.current) setError(errorMessage(e, 'We could not load your requests.'));
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return () => {
      seq.current += 1;
    };
  }, [load]);

  const loadMore = async () => {
    if (more) return;
    setMore(true);
    setMoreError(null);
    try {
      const res = await storeApi.tickets(page + 1, PAGE_SIZE);
      setItems((prev) => {
        const seen = new Set(prev.map((t) => t.id));
        return [...prev, ...res.items.filter((t) => !seen.has(t.id))];
      });
      // A page with nothing new means the list has ended (items were added or removed while
      // the shopper was reading), so stop offering more.
      setTotal(res.items.length === 0 ? items.length : res.total);
      setPage(res.page);
    } catch (e) {
      setMoreError(errorMessage(e, 'We could not load more.'));
    } finally {
      setMore(false);
    }
  };

  return (
    <AccountShell title="Help and support">
      <section aria-labelledby="ask" className="overflow-hidden rounded-card bg-white">
        <div className="flex items-center gap-4 bg-market-pista p-4 md:gap-6 md:px-8">
          <Art name="help-team" className="h-20 w-20 shrink-0 md:h-28 md:w-28" />
          <div>
            <h2 id="ask" className="text-title">
              How can we help?
            </h2>
            <p className="mt-1 text-copy text-ink">
              Pick what it is about. We reply here{emailRepliesReach(customer) ? ' and by email' : ''}.
            </p>
          </div>
        </div>
        <ul className="grid grid-cols-3 gap-2 p-3 sm:grid-cols-6 md:p-5">
          {HELP_TOPICS.map((t) => (
            <li key={t.key}>
              <Link
                href={`/store/support/new/?category=${t.key}`}
                className="flex h-full flex-col items-center rounded-2xl border-2 border-line p-2 text-center transition hover:border-forest hover:bg-market-pista/40 active:scale-[0.98]"
              >
                <Art name={t.art} className="h-20 w-20 md:h-24 md:w-24" />
                <span className="mt-1 text-note font-semibold text-ink">{t.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="yours" className="mt-8">
        <h2 id="yours" className="text-title">
          Your requests
        </h2>
        {loading ? (
          <LoadingBlock label="Loading your requests" />
        ) : error ? (
          <div className="mt-4">
            <ErrorPanel message={error} onRetry={() => void load()} />
          </div>
        ) : items.length === 0 ? (
          <div className="mt-4 flex items-center gap-4 rounded-card bg-white p-5">
            <Art name="help-done" className="h-20 w-20 shrink-0" />
            <p className="text-copy text-ink">
              <span className="block font-semibold">No requests yet</span>
              What you send us will show here with our replies.
            </p>
          </div>
        ) : (
          <>
            <ul className="mt-4 space-y-3">
              {items.map((t) => {
                const st = TICKET_STATUS[t.status] ?? { label: t.status, tone: 'neutral' as const };
                return (
                  <li key={t.id}>
                    <Link
                      href={`/store/support/${encodeURIComponent(t.code)}/`}
                      className={`flex items-center gap-3 rounded-card border-2 bg-white p-3 transition hover:bg-market-maida md:gap-5 md:p-4 ${
                        t.customer_unread ? 'border-yellow-deep' : 'border-transparent'
                      }`}
                    >
                      <Art name={topicArt(t.category)} className="h-16 w-16 shrink-0 md:h-20 md:w-20" />
                      <span className="min-w-0 flex-1">
                        <span className="block break-words text-copy font-semibold text-ink">{t.subject}</span>
                        {t.last_message && (
                          <span className="line-clamp-1 break-words text-note text-ink-muted">
                            {t.last_message.author === 'staff' ? 'Organikally: ' : 'You: '}
                            {t.last_message.preview}
                          </span>
                        )}
                        <span className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                          {t.customer_unread && (
                            <span className="rounded-full bg-yellow px-3 py-0.5 text-[0.8125rem] font-semibold text-ink">
                              New reply
                            </span>
                          )}
                          <Pill tone={st.tone}>{st.label}</Pill>
                          <span className="text-[0.8125rem] text-ink-muted">
                            {t.code} · {formatDateTime(t.updated_at)}
                          </span>
                        </span>
                      </span>
                      <ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
            {moreError && (
              <Notice tone="error" className="mt-4">
                {moreError}
              </Notice>
            )}
            {items.length < total && (
              <div className="mt-6 text-center">
                <button type="button" onClick={() => void loadMore()} disabled={more} className={BTN_SECONDARY}>
                  {more && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Show more
                </button>
              </div>
            )}
          </>
        )}
      </section>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {ELSEWHERE.map((e) => (
          <li key={e.href}>
            <Link
              href={e.href}
              className="flex h-full items-center gap-4 rounded-card border border-line bg-surface p-4 transition hover:bg-white"
            >
              <Art name={e.art} className="h-16 w-16 shrink-0" />
              <span>
                <span className="block text-copy font-semibold text-forest">{e.title}</span>
                <span className="block text-note text-ink-muted">{e.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </AccountShell>
  );
}
