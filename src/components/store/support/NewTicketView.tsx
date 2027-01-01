'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, Loader2, PackageOpen } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import { MAX_SUBJECT, MAX_TICKET_BODY, emailRepliesReach } from '@/lib/store/return-rules';
import { SUBJECT_IDEAS, TICKET_TOPICS, topicArt } from '@/lib/store/help-topics';
import { TICKET_STEPS, ticketProblem, ticketStartStep } from '@/lib/store/new-ticket';
import { formatDate } from '@/lib/format';
import { Notice } from '@/components/store/ui/Notice';
import BackLink from '@/components/store/ui/BackLink';
import StepBar from '@/components/store/ui/StepBar';
import TopicTiles from './TopicTiles';
import { nameOf } from '@/components/market/data';
import { BTN_PRIMARY, BTN_SECONDARY, CARD, FIELD, LABEL, PAGE } from '@/components/store/ui/styles';
import type { StoreOrderView, TicketCategory } from '@/lib/store/types';

export default function NewTicketView({
  presetOrder,
  presetCategory,
}: {
  presetOrder?: string;
  presetCategory?: TicketCategory;
}) {
  const router = useRouter();
  const { customer } = useAuth();
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<TicketCategory | ''>(
    presetCategory ?? (presetOrder ? 'order' : ''),
  );
  const [step, setStep] = useState(() => ticketStartStep(presetOrder, presetCategory));
  const [showAll, setShowAll] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  const [orderCode, setOrderCode] = useState(presetOrder ?? '');
  const [orders, setOrders] = useState<StoreOrderView[] | null>(null);
  const [ordersFailed, setOrdersFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);

  useEffect(() => {
    let cancelled = false;
    storeApi
      .orders({ page: 1, page_size: 50 })
      .then((r) => !cancelled && setOrders(r.items))
      .catch(() => !cancelled && setOrdersFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  // Move to the new question, but never on first load.
  useEffect(() => {
    if (!moved.current) return;
    topRef.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ block: 'nearest' });
  }, [step]);

  const goTo = (n: number) => {
    moved.current = true;
    setError(null);
    setStep(n);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    const problem = ticketProblem(step, { category, subject, body });
    if (problem) return setError(problem);
    if (step < TICKET_STEPS.length - 1) return goTo(step + 1);
    if (!category) return goTo(0);
    setError(null);
    sending.current = true;
    setBusy(true);
    try {
      const t = await storeApi.createTicket({
        subject: subject.trim(),
        body: body.trim(),
        category,
        ...(orderCode ? { order_code: orderCode } : {}),
      });
      router.push(`/store/support/${encodeURIComponent(t.code)}/`);
    } catch (err) {
      sending.current = false;
      setBusy(false);
      if (err instanceof ApiError && err.uncertain) {
        // We do not know whether it was saved: do not invite a second copy.
        setError(
          `${err.message} Before you send it again, check your list of requests: it may have gone through.`,
        );
      } else {
        setError(errorMessage(err, 'We could not send your request. Please try again.'));
      }
    }
  };

  const topic = TICKET_TOPICS.find((t) => t.key === category);
  const known = orders?.some((o) => o.code === orderCode);
  const shown = (orders ?? []).filter((o, i) => showAll || i < 4 || o.code === orderCode);
  const last = step === TICKET_STEPS.length - 1;
  const question = [
    { title: 'What is it about?', help: 'Pick the closest one.' },
    { title: 'Is it about an order?', help: 'Tap it, or carry on without one.' },
    { title: 'Tell us', help: 'A few lines are enough.' },
  ][step]!;

  const orderCard = (code: string, title: string, detail: string, pictures: string[]) => {
    const on = orderCode === code;
    return (
      <button
        key={code || 'none'}
        type="button"
        aria-pressed={on}
        onClick={() => setOrderCode(code)}
        className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition sm:gap-4 sm:p-4 ${
          on ? 'border-forest bg-market-pista/50' : 'border-line hover:border-ink/30'
        }`}
      >
        <span className="flex shrink-0 -space-x-6 sm:-space-x-4">
          {pictures.length > 0 ? (
            pictures.map((src) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="" width={64} height={64} className="h-16 w-16 rounded-xl border-2 border-white bg-surface object-cover" />
            ))
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-surface">
              <PackageOpen className="h-7 w-7 text-ink-muted" strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block break-words text-copy font-semibold text-ink">{title}</span>
          <span className="block text-note text-ink-muted">{detail}</span>
        </span>
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 ${
            on ? 'border-forest bg-forest text-paper' : 'border-line'
          }`}
        >
          {on && <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />}
        </span>
      </button>
    );
  };

  return (
    <div className={PAGE}>
      <div className="mx-auto max-w-3xl">
        <BackLink href="/store/support/">Help and support</BackLink>
        <header className="mt-4 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/help/help-team.webp" alt="" width={112} height={112} className="h-20 w-20 shrink-0 rounded-full bg-market-pista object-cover sm:h-28 sm:w-28" />
          <div>
            <h1 className="text-[1.75rem] leading-tight md:text-head">New request</h1>
            <p className="mt-1 text-copy text-ink">We will be on it within 24 hours.</p>
          </div>
        </header>
        {!emailRepliesReach(customer) && (
          <p className="mt-3 text-note text-ink-muted">
            Your email is not verified, so our reply shows only here.{' '}
            <Link href="/store/account/" className="font-semibold text-yellow-ink underline underline-offset-2">
              Verify your email
            </Link>{' '}
            to get it in your inbox too.
          </p>
        )}

        <div ref={topRef} className="mt-6 scroll-mt-28">
          <StepBar steps={TICKET_STEPS} step={step} onBack={goTo} />
          <form onSubmit={submit} className={`mt-4 ${CARD}`} noValidate>
            <div className="mb-6">
              <h2 tabIndex={-1} className="text-title outline-none">
                {question.title}
              </h2>
              <p className="mt-1 text-copy text-ink-muted">{question.help}</p>
            </div>

            {step === 0 && (
              <TopicTiles
                topics={TICKET_TOPICS}
                chosen={category}
                onPick={(key) => {
                  setCategory(key as TicketCategory);
                  setError(null);
                }}
              />
            )}

            {step === 1 && (
              <div className="space-y-3">
                <button
                  type="button"
                  aria-pressed={orderCode === ''}
                  onClick={() => setOrderCode('')}
                  className={`flex min-h-14 w-full items-center justify-between rounded-2xl border-2 px-4 text-left text-copy font-semibold text-ink transition ${
                    orderCode === '' ? 'border-forest bg-market-pista/50' : 'border-line hover:border-ink/30'
                  }`}
                >
                  Not about an order
                  {orderCode === '' && <Check className="h-5 w-5 text-forest" strokeWidth={3} aria-hidden="true" />}
                </button>
                {presetOrder && orders && !known && orderCard(presetOrder, presetOrder, 'This order', [])}
                {orders === null && !ordersFailed && (
                  <p className="flex items-center gap-2 text-note text-ink-muted" role="status">
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading your orders
                  </p>
                )}
                {shown.map((o) =>
                  orderCard(
                    o.code,
                    `${o.items[0] ? nameOf(o.items[0]) : 'Order'}${o.items.length > 1 ? ` and ${o.items.length - 1} more` : ''}`,
                    `${formatDate(o.created_at)} · ${o.code}`,
                    [...new Set(o.items.map((i) => i.image).filter(Boolean))].slice(0, 2),
                  ),
                )}
                {!showAll && (orders?.length ?? 0) > shown.length && (
                  <button type="button" onClick={() => setShowAll(true)} className={`${BTN_SECONDARY} min-h-11`}>
                    Show older orders
                  </button>
                )}
                {ordersFailed && (
                  <p className="text-note text-ink-muted">
                    We could not load your orders. You can carry on and write the order number in your message.
                  </p>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="space-y-5">
                <div className="flex items-center gap-4 rounded-2xl bg-surface p-3 sm:p-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/media/help/${topicArt(category)}.webp`} alt="" width={64} height={64} className="h-16 w-16 shrink-0" />
                  <p className="min-w-0 flex-1 text-copy text-ink">
                    <span className="block font-semibold">{topic?.label}</span>
                    <span className="block text-note text-ink-muted">
                      {orderCode ? `Order ${orderCode}` : 'Not about an order'}
                    </span>
                  </p>
                  <button type="button" onClick={() => goTo(0)} className="min-h-11 text-note font-semibold text-yellow-ink underline underline-offset-2">
                    Change
                  </button>
                </div>
                <div>
                  <label htmlFor="t-subject" className={LABEL}>
                    Subject
                  </label>
                  {(SUBJECT_IDEAS[category] ?? []).length > 0 && (
                    <div className="mb-3 flex flex-wrap gap-2">
                      {SUBJECT_IDEAS[category]!.map((idea) => (
                        <button
                          key={idea}
                          type="button"
                          aria-pressed={subject === idea}
                          onClick={() => {
                            setSubject(idea);
                            setError(null);
                          }}
                          className={`min-h-11 rounded-full border px-4 text-left text-note font-semibold transition ${
                            subject === idea ? 'border-forest bg-forest text-paper' : 'border-line text-ink hover:border-ink/30'
                          }`}
                        >
                          {idea}
                        </button>
                      ))}
                    </div>
                  )}
                  <input
                    id="t-subject"
                    type="text"
                    value={subject}
                    maxLength={MAX_SUBJECT}
                    disabled={busy}
                    onChange={(e) => {
                      setSubject(e.target.value);
                      setError(null);
                    }}
                    className={FIELD}
                  />
                </div>
                <div>
                  <label htmlFor="t-body" className={LABEL}>
                    Your message
                  </label>
                  <textarea
                    id="t-body"
                    rows={5}
                    value={body}
                    maxLength={MAX_TICKET_BODY}
                    disabled={busy}
                    onChange={(e) => {
                      setBody(e.target.value);
                      setError(null);
                    }}
                    className={`${FIELD} resize-y`}
                  />
                  {body.length > MAX_TICKET_BODY * 0.8 && (
                    <p className="tnum mt-1 text-right text-note text-ink-muted">
                      {body.length}/{MAX_TICKET_BODY}
                    </p>
                  )}
                </div>
              </div>
            )}

            {error && (
              <Notice tone="error" className="mt-5">
                {error}
              </Notice>
            )}

            <div className="mt-6 flex items-center gap-3 border-t border-line pt-5">
              {step > 0 && (
                <button type="button" onClick={() => goTo(step - 1)} disabled={busy} className={`${BTN_SECONDARY} min-h-12`}>
                  Back
                </button>
              )}
              <button type="submit" disabled={busy} className={`${BTN_PRIMARY} ml-auto flex-1 sm:flex-none`}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {last ? 'Send request' : 'Continue'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
