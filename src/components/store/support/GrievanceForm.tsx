'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { useAuth } from '@/lib/store/auth-context';
import {
  COMPLAINT_STEPS,
  EMPTY_COMPLAINT,
  complaintPayload,
  complaintProblem,
  subjectRoom,
  type ComplaintDraft,
} from '@/lib/store/complaint';
import { HELP_TOPICS } from '@/lib/store/help-topics';
import { Notice } from '@/components/store/ui/Notice';
import StepBar from '@/components/store/ui/StepBar';
import { BTN_PRIMARY, BTN_SECONDARY, CARD, FIELD, LABEL } from '@/components/store/ui/styles';

const ART = '/media/help';
const QUESTIONS = [
  { title: 'What is it about?', help: 'Pick the closest one.' },
  { title: 'What happened?', help: 'A few lines are enough.' },
  { title: 'Where do we reply?', help: 'Your complaint number goes to this email.' },
];

/** The public complaint form, one question at a time. No sign-in: the reply goes to the email given here. */
export default function GrievanceForm({ officerEmail }: { officerEmail: string }) {
  const { customer } = useAuth();
  const [draft, setDraft] = useState<ComplaintDraft>(EMPTY_COMPLAINT);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ code: string | null; email: string } | null>(null);
  const sending = useRef(false);
  const topRef = useRef<HTMLDivElement>(null);
  const moved = useRef(false);

  // A signed-in customer is not asked for what the shop already knows.
  useEffect(() => {
    if (!customer) return;
    setDraft((d) => ({
      ...d,
      name: d.name || customer.name,
      email: d.email || customer.email,
      phone: d.phone || (customer.phone ?? ''),
    }));
  }, [customer, sent]);

  // Move to the new question, but never on first load.
  useEffect(() => {
    if (!moved.current) return;
    topRef.current?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
    topRef.current?.scrollIntoView({ block: 'nearest' });
  }, [step, sent]);

  const set =
    (key: keyof ComplaintDraft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setError(null);
      setDraft((d) => ({ ...d, [key]: e.target.value }));
    };

  const goTo = (n: number) => {
    moved.current = true;
    setError(null);
    setStep(n);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    const problem = complaintProblem(step, draft);
    if (problem) return setError(problem);
    if (step < COMPLAINT_STEPS.length - 1) return goTo(step + 1);
    sending.current = true;
    setBusy(true);
    setError(null);
    try {
      const r = await storeApi.sendGrievance(complaintPayload(draft));
      moved.current = true;
      setSent({ code: r.code, email: draft.email.trim() });
      setDraft(EMPTY_COMPLAINT);
      setStep(0);
    } catch (err) {
      setError(
        err instanceof ApiError && err.uncertain
          ? `We could not tell whether it reached us. Check your email for a complaint number before sending it again, or write to ${officerEmail}.`
          : errorMessage(err, 'We could not send your complaint. Please try again.'),
      );
    }
    sending.current = false;
    setBusy(false);
  };

  if (sent) {
    return (
      <div ref={topRef} className={`scroll-mt-28 text-center ${CARD}`} role="status">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`${ART}/help-postbox.webp`} alt="" width={176} height={176} className="mx-auto h-44 w-44" />
        <h2 tabIndex={-1} className="mt-4 text-title outline-none">
          We have your complaint
        </h2>
        {sent.code && <p className="tnum mt-3 text-head text-forest">{sent.code}</p>}
        <p className="mx-auto mt-3 max-w-md text-copy text-ink">
          We are emailing this number to {sent.email}. We will be on it within 24 hours.
        </p>
        <button type="button" onClick={() => setSent(null)} className={`mt-6 ${BTN_SECONDARY} min-h-12`}>
          Send another
        </button>
      </div>
    );
  }

  const topic = HELP_TOPICS.find((t) => t.key === draft.topic);
  const last = step === COMPLAINT_STEPS.length - 1;
  const question = QUESTIONS[step]!;

  const field = (
    id: keyof ComplaintDraft,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    optional = false,
  ) => (
    <div>
      <label htmlFor={`g-${id}`} className={LABEL}>
        {label} {optional && <span className="font-normal text-ink-muted">(optional)</span>}
      </label>
      <input id={`g-${id}`} value={draft[id]} onChange={set(id)} disabled={busy} className={FIELD} {...props} />
    </div>
  );

  return (
    <div ref={topRef} className="scroll-mt-28">
      <StepBar steps={COMPLAINT_STEPS} step={step} onBack={goTo} />
      <form onSubmit={submit} className={`mt-4 ${CARD}`} noValidate>
        <div className="mb-6">
          <h2 tabIndex={-1} className="text-title outline-none">
            {question.title}
          </h2>
          <p className="mt-1 text-copy text-ink-muted">{question.help}</p>
        </div>

        {step === 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {HELP_TOPICS.map((t) => {
              const on = draft.topic === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setDraft((d) => ({ ...d, topic: t.key }));
                    setError(null);
                  }}
                  className={`flex flex-col items-center rounded-2xl border-2 p-3 text-center transition active:scale-[0.98] ${
                    on ? 'border-forest bg-market-pista/50' : 'border-line hover:border-ink/30'
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${ART}/${t.art}.webp`} alt="" width={128} height={128} className="h-24 w-24 sm:h-32 sm:w-32" />
                  <span className="mt-2 text-copy font-semibold text-ink">{t.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            {field('subject', 'In a few words', { maxLength: subjectRoom(draft.topic) })}
            <div>
              <label htmlFor="g-body" className={LABEL}>
                Your complaint
              </label>
              <textarea
                id="g-body"
                value={draft.body}
                onChange={set('body')}
                disabled={busy}
                rows={6}
                maxLength={4000}
                className={FIELD}
              />
            </div>
            {field('order_code', 'Order number', { maxLength: 40, placeholder: 'STORE-0001' }, true)}
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            {topic && (
              <div className="flex items-center gap-4 rounded-2xl bg-surface p-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`${ART}/${topic.art}.webp`} alt="" width={64} height={64} className="h-16 w-16 shrink-0" />
                <p className="min-w-0 flex-1 text-copy text-ink">
                  <span className="block text-note text-ink-muted">{topic.label}</span>
                  <span className="block break-words font-semibold">{draft.subject}</span>
                </p>
                <button type="button" onClick={() => goTo(1)} className="min-h-11 text-note font-semibold text-yellow-ink underline underline-offset-2">
                  Change
                </button>
              </div>
            )}
            <div className="grid gap-5 md:grid-cols-2">
              {field('name', 'Your name', { autoComplete: 'name', maxLength: 80 })}
              {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 120 })}
              {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', maxLength: 20 }, true)}
            </div>
          </div>
        )}

        {/* Left empty by people; robots fill every box. */}
        <input
          type="text"
          name="website"
          value={draft.website}
          onChange={set('website')}
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute left-[-9999px] h-0 w-0 opacity-0"
        />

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
            {last ? 'Send complaint' : 'Continue'}
          </button>
        </div>
      </form>
    </div>
  );
}
