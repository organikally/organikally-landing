'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Loader2, SendHorizontal } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { MAX_TICKET_BODY, TICKET_CATEGORIES, TICKET_STATUS } from '@/lib/store/return-rules';
import { useLiveRefresh } from '@/lib/store/use-live-refresh';
import { chatDays, chatState, chatTime } from '@/lib/store/ticket-chat';
import ConfirmDialog from '@/components/store/ui/ConfirmDialog';
import { ErrorPanel, LoadingBlock, Notice, Pill } from '@/components/store/ui/Notice';
import BackLink from '@/components/store/ui/BackLink';
import { BTN_PRIMARY, FIELD, PAGE } from '@/components/store/ui/styles';
import type { TicketView } from '@/lib/store/types';

const REFRESH_MS = 30_000;
const TEAM = '/media/help/help-team.webp';

export default function TicketThreadView({ code }: { code: string }) {
  const [ticket, setTicket] = useState<TicketView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [staleError, setStaleError] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [closing, setClosing] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);
  const have = useRef(false);
  const seq = useRef(0);
  const sendingRef = useRef(false);
  const closingRef = useRef(false);
  const endRef = useRef<HTMLLIElement>(null);
  const boxRef = useRef<HTMLTextAreaElement>(null);
  // Pictures of the packs in the order being asked about. The chat works without them.
  const [packs, setPacks] = useState<string[]>([]);

  const load = useCallback(async () => {
    const mine = ++seq.current;
    try {
      const t = await storeApi.ticket(code);
      if (mine !== seq.current) return;
      have.current = true;
      setTicket(t);
      setError(null);
      setStaleError(null);
    } catch (e) {
      if (mine !== seq.current) return;
      const msg = errorMessage(e, 'We could not load this request.');
      if (have.current) setStaleError(msg);
      else setError(msg);
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [code]);

  useEffect(() => {
    void load();
    return () => {
      seq.current += 1;
    };
  }, [load]);

  // Pick up a staff reply while the page is open, but only while it is visible.
  useLiveRefresh(() => (sendingRef.current ? undefined : load()), REFRESH_MS);

  const orderCode = ticket?.order_code;
  useEffect(() => {
    if (!orderCode) return;
    let live = true;
    storeApi
      .order(orderCode)
      .then((o) => live && setPacks(o.items.map((i) => i.image).filter(Boolean).slice(0, 3)))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [orderCode]);

  // The box grows with the message, up to a few lines.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.style.height = 'auto';
    box.style.height = `${Math.min(box.scrollHeight + 2, 160)}px`;
  }, [reply]);

  const count = ticket?.messages.length ?? 0;
  useEffect(() => {
    if (count > 0) endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [count]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sendingRef.current || !reply.trim()) return;
    sendingRef.current = true;
    setSending(true);
    setReplyError(null);
    try {
      const sent = await storeApi.replyTicket(code, reply.trim());
      seq.current += 1; // a refresh that started before this reply must not overwrite it
      setTicket(sent);
      setReply('');
    } catch (err) {
      if (err instanceof ApiError && err.uncertain) {
        setReplyError(
          `${err.message} Your message may have been sent: check the conversation above before sending it again.`,
        );
        void load();
      } else {
        setReplyError(errorMessage(err, 'We could not send your message. Please try again.'));
        // 409: closed or full. Show the request as it now is.
        if (err instanceof ApiError && err.status === 409) void load();
      }
    } finally {
      sendingRef.current = false;
      setSending(false);
    }
  };

  const closeIt = async () => {
    if (closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    setCloseError(null);
    try {
      const closed = await storeApi.closeTicket(code);
      seq.current += 1;
      setTicket(closed);
      setConfirm(false);
    } catch (err) {
      setCloseError(errorMessage(err, 'We could not close this request. Please try again.'));
      if (err instanceof ApiError && err.status === 409) void load();
    } finally {
      closingRef.current = false;
      setClosing(false);
    }
  };

  if (loading) return <LoadingBlock label="Loading your request" />;
  if (error || !ticket) {
    return (
      <div className={PAGE}>
        <ErrorPanel
          title={`Request ${code}`}
          message={error ?? 'We could not find this request.'}
          onRetry={() => void load()}
        />
        <p className="mt-6 text-center">
          <Link href="/store/support/" className="font-semibold text-yellow-ink hover:text-ink">
            All requests
          </Link>
        </p>
      </div>
    );
  }

  const st = TICKET_STATUS[ticket.status] ?? { label: ticket.status, tone: 'neutral' as const };
  const closed = ticket.status === 'closed';
  const category =
    ticket.category === 'grievance'
      ? 'Complaint'
      : TICKET_CATEGORIES.find((c) => c.value === ticket.category)?.label;

  const last = ticket.messages[ticket.messages.length - 1];
  const state = chatState(ticket.status, last?.author);

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <BackLink href="/store/support/">Help and support</BackLink>

        {staleError && (
          <Notice tone="warn" className="mt-4">
            We could not refresh this conversation ({staleError}).{' '}
            <button type="button" onClick={() => void load()} className="font-semibold underline">
              Refresh
            </button>
          </Notice>
        )}

        <section className="mt-4 rounded-card bg-white">
          <header className="flex items-start gap-4 p-4 sm:p-6">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={TEAM} alt="" width={80} height={80} className="h-16 w-16 shrink-0 rounded-full bg-surface object-cover sm:h-20 sm:w-20" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <p className="text-note font-semibold text-ink-muted">Organikally support</p>
                <Pill tone={st.tone}>{st.label}</Pill>
              </div>
              <h1 className="mt-1 break-words text-title">{ticket.subject}</h1>
              <p className="mt-1 text-note text-ink-muted">
                {ticket.code}
                {category ? ` · ${category}` : ''}
              </p>
            </div>
          </header>

          {ticket.order_code && (
            <Link
              href={`/store/orders/${encodeURIComponent(ticket.order_code)}/`}
              className="flex min-h-16 items-center gap-3 border-t border-line px-4 py-3 transition hover:bg-surface sm:px-6"
            >
              {packs.length > 0 && (
                <span className="flex shrink-0 -space-x-3">
                  {packs.map((src) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="" width={48} height={48} className="h-12 w-12 rounded-xl border-2 border-white bg-surface object-cover" />
                  ))}
                </span>
              )}
              <span className="min-w-0 flex-1 text-note text-ink">
                About order <span className="font-semibold">{ticket.order_code}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
            </Link>
          )}

          <ol className="space-y-3 border-t border-line bg-surface px-3 py-5 sm:px-6" aria-label="Conversation" aria-live="polite">
            {chatDays(ticket.messages).map((day) => (
              <li key={day.messages[0]!.id}>
                {day.label && (
                  <p className="mx-auto w-fit rounded-full bg-white px-3 py-1 text-[0.8125rem] font-semibold text-ink-muted">
                    {day.label}
                  </p>
                )}
                <ol className="mt-3 space-y-3">
                  {day.messages.map((m) => {
                    const mine = m.author === 'customer';
                    return (
                      <li key={m.id} className={`flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}>
                        {!mine && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={TEAM} alt="" width={36} height={36} className="h-9 w-9 shrink-0 rounded-full bg-white object-cover" />
                        )}
                        <div
                          className={`max-w-[82%] rounded-3xl px-4 py-2.5 text-ink ${
                            mine ? 'rounded-br-md bg-market-pista' : 'rounded-bl-md bg-white'
                          }`}
                        >
                          <span className="sr-only">{mine ? 'You:' : 'Organikally:'}</span>
                          <p className="whitespace-pre-line break-words text-copy">{m.body}</p>
                          <p className="tnum mt-1 text-right text-[0.8125rem] text-ink-muted">{chatTime(m.at)}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </li>
            ))}
            {state && (
              <li className="flex flex-col items-center pt-3 text-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/media/help/${state.art}.webp`} alt="" width={112} height={112} className="h-28 w-28 object-contain" />
                <p className="mt-2 text-copy font-semibold text-ink">{state.title}</p>
                <p className="text-note text-ink-muted">{state.text}</p>
              </li>
            )}
            <li ref={endRef} className="scroll-mb-40" aria-hidden="true" />
          </ol>

          <div className="sticky bottom-0 rounded-b-card border-t border-line bg-white p-3 sm:px-6 sm:py-4">
            {closed ? (
              <div className="flex justify-center">
                <Link href="/store/support/new/" className={BTN_PRIMARY}>
                  Open a new request
                </Link>
              </div>
            ) : (
              <form onSubmit={send}>
                {replyError && (
                  <Notice tone="error" className="mb-3">
                    {replyError}
                  </Notice>
                )}
                <div className="flex items-end gap-2">
                  <label htmlFor="reply" className="sr-only">
                    {ticket.status === 'resolved' ? 'Reply to reopen this request' : 'Your reply'}
                  </label>
                  <textarea
                    id="reply"
                    ref={boxRef}
                    rows={1}
                    value={reply}
                    maxLength={MAX_TICKET_BODY}
                    disabled={sending}
                    placeholder="Write a message"
                    onChange={(e) => setReply(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) e.currentTarget.form?.requestSubmit();
                    }}
                    className={`${FIELD} resize-none rounded-3xl`}
                  />
                  <button
                    type="submit"
                    disabled={sending || !reply.trim()}
                    aria-label="Send reply"
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-yellow text-ink transition hover:bg-yellow-deep active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {sending ? (
                      <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    ) : (
                      <SendHorizontal className="h-5 w-5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {reply.length > MAX_TICKET_BODY * 0.8 && (
                  <p className="tnum mt-1 text-right text-note text-ink-muted">
                    {reply.length}/{MAX_TICKET_BODY}
                  </p>
                )}
              </form>
            )}
          </div>
        </section>

        {!closed && (
          <p className="mt-4 text-center text-note text-ink-muted">
            All sorted?{' '}
            <button
              type="button"
              onClick={() => {
                setCloseError(null);
                setConfirm(true);
              }}
              className="min-h-11 font-semibold text-ink underline underline-offset-2"
            >
              Close this request
            </button>
          </p>
        )}
      </div>

      <ConfirmDialog
        open={confirm}
        title="Close this request?"
        confirmLabel="Close request"
        cancelLabel="Keep it open"
        busy={closing}
        error={closeError}
        onConfirm={() => void closeIt()}
        onClose={() => setConfirm(false)}
      >
        <p>Close it if your question is answered. You can always open a new request later.</p>
      </ConfirmDialog>
    </div>
  );
}
