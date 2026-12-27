'use client';

import { useState, type FormEvent } from 'react';
import { Search, ArrowRight } from 'lucide-react';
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
    <div className="rounded-card border border-forest/12 bg-paper p-6 shadow-sm md:p-8">
      <form onSubmit={onSubmit} noValidate>
        <label htmlFor="auth-marker" className="block font-heading text-base font-bold uppercase tracking-[-0.01em] text-forest">
          What does it say?
        </label>
        <p id="auth-help" className="mt-2 text-sm leading-relaxed text-ink-muted">
          Type the batch number or a date from your pack. This explains what it means. It does not
          look the pack up, so write to us with any question about it.
        </p>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            id="auth-marker"
            type="text"
            inputMode="text"
            autoComplete="off"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-describedby="auth-help"
            aria-invalid={error ? true : undefined}
            placeholder="e.g. batch B2409 or 12 Sep 2026"
            className="min-h-11 flex-1 rounded-chip border border-line bg-paper px-4 text-ink placeholder:text-ink-faint focus:border-yellow-ink focus:outline-none focus:ring-2 focus:ring-yellow-ink/20"
          />
          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-forest px-6 py-3 font-semibold text-cream transition hover:bg-forest-deep active:scale-[.98]"
          >
            <Search className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            Explain it
          </button>
        </div>
      </form>

      <div aria-live="polite" className="mt-5">
        {error && <p className="text-sm font-medium text-rust">{error}</p>}
        {result && (
          <div className="rounded-chip border-l-4 border-yellow bg-surface p-5">
            <p className="font-heading text-sm font-bold uppercase tracking-[-0.01em] text-forest">
              {result.heading}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{result.body}</p>
            <a
              href={verifyMailto(entered)}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-forest hover:text-forest-deep"
            >
              Write to us about this pack
              <ArrowRight className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
