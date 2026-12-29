'use client';

import { useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ApiError, errorMessage, storeApi } from '@/lib/store/client';
import { Notice } from '@/components/store/ui/Notice';
import { BTN_PRIMARY, CARD, FIELD, LABEL } from '@/components/store/ui/styles';

const EMPTY = { name: '', email: '', phone: '', order_code: '', subject: '', body: '', website: '' };

/** The public complaint form. No sign-in: the reply goes to the email given here. */
export default function GrievanceForm({ officerEmail }: { officerEmail: string }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState<{ code: string | null; email: string } | null>(null);
  const sending = useRef(false);

  const set =
    (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending.current) return;
    setError(null);
    if (!form.name.trim()) return setError('Write your name.');
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      return setError('Write your email address, so we can reply.');
    if (!form.subject.trim()) return setError('Say in a few words what went wrong.');
    if (!form.body.trim()) return setError('Write your complaint.');
    sending.current = true;
    setBusy(true);
    try {
      const r = await storeApi.sendGrievance({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        order_code: form.order_code.trim() || undefined,
        subject: form.subject.trim(),
        body: form.body.trim(),
        website: form.website,
      });
      setSent({ code: r.code, email: form.email.trim() });
      setForm(EMPTY);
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
      <div className={CARD} role="status">
        <h3 className="text-title">We have your complaint</h3>
        {sent.code && (
          <p className="tnum mt-4 text-lead font-semibold text-forest">Number {sent.code}</p>
        )}
        <p className="mt-2 text-copy text-ink">
          We are emailing this number to {sent.email}. We reply within 48 hours.
        </p>
        <button type="button" onClick={() => setSent(null)} className={`mt-6 ${BTN_PRIMARY}`}>
          Send another
        </button>
      </div>
    );
  }

  const field = (
    id: keyof typeof EMPTY,
    label: string,
    props: React.InputHTMLAttributes<HTMLInputElement>,
    optional = false,
  ) => (
    <div>
      <label htmlFor={`g-${id}`} className={LABEL}>
        {label} {optional && <span className="font-normal text-ink-muted">(optional)</span>}
      </label>
      <input
        id={`g-${id}`}
        value={form[id]}
        onChange={set(id)}
        disabled={busy}
        className={FIELD}
        {...props}
      />
    </div>
  );

  return (
    <form onSubmit={submit} className={`space-y-6 ${CARD}`} noValidate>
      <div className="grid gap-6 md:grid-cols-2">
        {field('name', 'Your name', { autoComplete: 'name', maxLength: 80 })}
        {field('email', 'Email', { type: 'email', autoComplete: 'email', maxLength: 120 })}
        {field('phone', 'Phone', { type: 'tel', autoComplete: 'tel', maxLength: 20 }, true)}
        {field('order_code', 'Order number', { maxLength: 40, placeholder: 'STORE-0001' }, true)}
      </div>
      {field('subject', 'What went wrong, in a few words', { maxLength: 160 })}
      <div>
        <label htmlFor="g-body" className={LABEL}>
          Your complaint
        </label>
        <textarea
          id="g-body"
          value={form.body}
          onChange={set('body')}
          disabled={busy}
          rows={6}
          maxLength={4000}
          className={FIELD}
        />
      </div>
      {/* Left empty by people; robots fill every box. */}
      <input
        type="text"
        name="website"
        value={form.website}
        onChange={set('website')}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute left-[-9999px] h-0 w-0 opacity-0"
      />
      {error && <Notice tone="error">{error}</Notice>}
      <button type="submit" disabled={busy} className={BTN_PRIMARY}>
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        Send complaint
      </button>
    </form>
  );
}
