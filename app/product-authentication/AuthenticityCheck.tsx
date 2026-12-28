'use client';

import { useState, type FormEvent } from 'react';
import { BTN_PRIMARY, FIELD, LABEL, LINK } from '@/components/store/ui/styles';
import { DEFAULT_SUPPORT_EMAIL } from '@/lib/legal';

// A friendly, honest helper. It does NOT query a live database. It reads what the
// buyer typed, works out whether it looks like a date or a batch number, and
// explains what that marker should tell them, then points them to us to confirm a
// specific pack. No fake lookups, no invented "verified" result.

type Guidance = { kind: 'date' | 'code' | 'unknown'; heading: string; body: string };

// Loose shape checks only, to tailor the explanation. Never a pass/fail verdict.
const looksLikeDate = (v: string) =>
  /\b(\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2,4})\b/.test(v) ||
  /(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i.test(v);
const looksLikeCode = (v: string) => /[a-z]/i.test(v) && /\d/.test(v);

function readMarker(raw: string): Guidance {
  const v = raw.trim();
  if (looksLikeDate(v)) {
    return {
      kind: 'date',
      heading: 'That reads like a date',
      body: 'Look at the words beside it. “Packed On” is the day the pack was filled, so nearer is fresher. “Use By” is the last day to use it.',
    };
  }
  if (looksLikeCode(v)) {
    return {
      kind: 'code',
      heading: 'That reads like a batch number',
      body: 'Packs filled together share a batch number. Keep it handy if you write to us about this pack.',
    };
  }
  return {
    kind: 'unknown',
    heading: 'We could not tell what that is',
    body: 'Look for “Packed On”, “Use By” or “Batch No.” on the label and type what is printed beside it. If you are still unsure, write to us.',
  };
}

const verifyMailto = (entered: string) =>
  `mailto:${DEFAULT_SUPPORT_EMAIL}?subject=${encodeURIComponent('About a pack')}&body=${encodeURIComponent(
    `Hi Organikally, I have a question about a pack. It reads: ${entered}`,
  )}`;

export default function AuthenticityCheck() {
  const [value, setValue] = useState('');
  const [result, setResult] = useState<Guidance | null>(null);
  const [error, setError] = useState('');
  const [entered, setEntered] = useState('');

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const v = value.trim();
    if (!v) {
      setError('Type the batch number or a date printed on your pack.');
      setResult(null);
      return;
    }
    setError('');
    setEntered(v);
    setResult(readMarker(v));
  }

  return (
    <section
      aria-labelledby="read"
      className="grid gap-8 rounded-[32px] bg-market-wheat p-6 md:p-12 lg:grid-cols-2 lg:gap-16 lg:rounded-[40px]"
    >
      <div>
        <h2 id="read" className="text-head">
          What does yours say?
        </h2>
        <p id="auth-help" className="mt-4 text-pretty text-copy text-ink">
          Type the batch number or a date from your pack and we will explain it. This does not look
          the pack up, so write to us with any question about it.
        </p>
      </div>
      <div>
        <form onSubmit={onSubmit} noValidate>
          <label htmlFor="auth-marker" className={LABEL}>
            Batch number or date
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="auth-marker"
              type="text"
              inputMode="text"
              autoComplete="off"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              aria-describedby="auth-help"
              aria-invalid={error ? true : undefined}
              placeholder="B2409 or 12 Sep 2026"
              className={`${FIELD} flex-1`}
            />
            <button type="submit" className={BTN_PRIMARY}>
              Explain it
            </button>
          </div>
        </form>
        <div aria-live="polite">
          {error && <p className="mt-3 text-copy font-medium text-red-800">{error}</p>}
          {result && (
            <div className="mt-6 rounded-2xl bg-white p-6">
              <p className="text-copy font-semibold text-ink">{result.heading}</p>
              <p className="mt-2 text-copy text-ink">{result.body}</p>
              <a href={verifyMailto(entered)} className={`${LINK} mt-3 inline-block py-1`}>
                Write to us about this pack
              </a>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
