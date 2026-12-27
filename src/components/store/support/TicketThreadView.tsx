'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { MAX_TICKET_BODY, TICKET_CATEGORIES, TICKET_STATUS } from '@/lib/store/return-rules';
import { formatDateTime } from '@/lib/format';
import ConfirmDialog from '@/components/store/ui/ConfirmDialog';
import { ErrorPanel, LoadingBlock, Notice, Pill } from '@/components/store/ui/Notice';
import BackLink from '@/components/store/ui/BackLink';
import { BTN_PRIMARY, BTN_SECONDARY, CARD, FIELD, LABEL, PAGE } from '@/components/store/ui/styles';
import type { TicketView } from '@/lib/store/types';

const REFRESH_MS = 60_000;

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
  const endRef = useRef<HTMLDivElement>(null);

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
  useEffect(() => {
    const tick = () => {
      if (document.visibilityState === 'visible' && !sendingRef.current) void load();
    };
    const id = setInterval(tick, REFRESH_MS);
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [load]);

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
  const category = TICKET_CATEGORIES.find((c) => c.value === ticket.category)?.label;

  return (
    <div className={PAGE}>
      <BackLink href="/store/support/">Help and support</BackLink>
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h1 className="break-words text-head">{ticket.subject}</h1>
        <Pill tone={st.tone}>{st.label}</Pill>
      </div>
      <p className="mt-1 text-note text-ink-muted">
        {ticket.code}
        {category ? ` · ${category}` : ''}
        {ticket.order_code && (
          <>
            {' · order '}
            <Link
              href={`/store/orders/${encodeURIComponent(ticket.order_code)}/`}
              className="font-semibold text-yellow-ink hover:text-ink"
            >
              {ticket.order_code}
            </Link>
          </>
        )}
      </p>

      {staleError && (
        <Notice tone="warn" className="mt-4">
          We could not refresh this conversation ({staleError}).{' '}
          <button type="button" onClick={() => void load()} className="font-semibold underline">
            Refresh
          </button>
        </Notice>
      )}

      <div className={`mt-8 max-w-3xl ${CARD}`}>
        <ol className="space-y-4" aria-label="Conversation" aria-live="polite">
          {ticket.messages.map((m) => (
            <li
              key={m.id}
              className={`flex ${m.author === 'customer' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[88%] rounded-2xl px-4 py-3 ${
                  m.author === 'customer' ? 'bg-market-pista text-ink' : 'bg-market-ground text-ink'
                }`}
              >
                <p className="text-note font-semibold text-ink-muted">
                  {m.author === 'customer' ? 'You' : 'Organikally'}
                </p>
                <p className="mt-1 whitespace-pre-line break-words text-copy">{m.body}</p>
                <p className="tnum mt-1.5 text-note text-ink-muted">{formatDateTime(m.at)}</p>
              </div>
            </li>
          ))}
          <div ref={endRef} />
        </ol>

        <div className="mt-8 border-t border-line pt-8">
          {closed ? (
            <Notice tone="info">
              This request is closed.{' '}
              <Link href="/store/support/new/" className="font-semibold underline">
                Open a new one
              </Link>{' '}
              if you still need help.
            </Notice>
          ) : (
            <form onSubmit={send}>
              <label htmlFor="reply" className={LABEL}>
                {ticket.status === 'resolved'
                  ? 'Still need help? Reply to reopen this request'
                  : 'Your reply'}
              </label>
              <textarea
                id="reply"
                rows={4}
                value={reply}
                maxLength={MAX_TICKET_BODY}
                disabled={sending}
                onChange={(e) => setReply(e.target.value)}
                className={`${FIELD} resize-y`}
              />
              <p className="tnum mt-1 text-right text-note text-ink-muted">
                {reply.length}/{MAX_TICKET_BODY}
              </p>
              {replyError && (
                <Notice tone="error" className="mb-3">
                  {replyError}
                </Notice>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <button type="submit" disabled={sending || !reply.trim()} className={BTN_PRIMARY}>
                  {sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Send reply
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCloseError(null);
                    setConfirm(true);
                  }}
                  className={BTN_SECONDARY}
                >
                  Close this request
                </button>
              </div>
            </form>
          )}
        </div>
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
