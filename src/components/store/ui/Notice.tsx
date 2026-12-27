import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, RotateCw } from 'lucide-react';

type Tone = 'info' | 'warn' | 'error' | 'success';

const TONES: Record<Tone, string> = {
  info: 'bg-market-pista text-ink',
  success: 'bg-market-pista text-forest-deep',
  warn: 'bg-yellow/15 text-ink',
  error: 'bg-red-50 text-red-700',
};

// One inline message. Errors are announced to screen readers (role=alert); the rest
// politely (role=status).
export function Notice({
  tone = 'info',
  children,
  className = '',
}: {
  tone?: Tone;
  children: ReactNode;
  className?: string;
}) {
  const Icon =
    tone === 'error' || tone === 'warn' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-2xl px-4 py-3 text-note ${TONES[tone]} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  );
}

export function LoadingBlock({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-label={label}>
      <Loader2 className="h-6 w-6 animate-spin text-ink-faint" />
    </div>
  );
}

// A failed load: say what happened and offer the retry in the same place.
export function ErrorPanel({
  message,
  onRetry,
  retrying = false,
  title = 'We could not load this',
}: {
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
  title?: string;
}) {
  return (
    <div className="mx-auto max-w-xl rounded-card bg-white px-6 py-12 text-center" role="alert">
      <AlertCircle className="mx-auto h-8 w-8 text-red-700" strokeWidth={1.5} aria-hidden="true" />
      <h1 className="mt-4 text-title">{title}</h1>
      <p className="mt-2 break-words text-copy text-ink">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-yellow px-8 text-copy font-semibold text-ink transition hover:bg-yellow-deep disabled:opacity-60"
        >
          {retrying ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RotateCw className="h-4 w-4" />
          )}
          Try again
        </button>
      )}
    </div>
  );
}

const PILL: Record<'good' | 'wait' | 'bad' | 'neutral', string> = {
  good: 'bg-market-pista text-forest',
  wait: 'bg-yellow/15 text-yellow-ink',
  bad: 'bg-red-50 text-red-700',
  neutral: 'bg-ink/10 text-ink',
};

export function Pill({
  tone,
  children,
}: {
  tone: 'good' | 'wait' | 'bad' | 'neutral';
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 text-note font-semibold ${PILL[tone]}`}
    >
      {children}
    </span>
  );
}
