import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2, Info, Loader2, RotateCw } from 'lucide-react';

type Tone = 'info' | 'warn' | 'error' | 'success';

const TONES: Record<Tone, string> = {
  info: 'bg-[#1B5E20]/8 text-ink',
  success: 'bg-[#1B5E20]/10 text-[#0E3B14]',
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
  const Icon = tone === 'error' || tone === 'warn' ? AlertCircle : tone === 'success' ? CheckCircle2 : Info;
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-2.5 rounded-card px-4 py-3 text-sm leading-relaxed ${TONES[tone]} ${className}`}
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
    <div className="mx-auto max-w-md rounded-card border border-line bg-surface px-6 py-10 text-center" role="alert">
      <AlertCircle className="mx-auto h-8 w-8 text-red-700" strokeWidth={1.5} aria-hidden="true" />
      <p className="mt-3 font-display text-xl text-ink">{title}</p>
      <p className="mt-2 break-words text-sm text-ink-muted">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="mt-5 inline-flex items-center gap-2 rounded-full bg-yellow px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-yellow-deep disabled:opacity-60"
        >
          {retrying ? <Loader2 className="h-4 w-4 animate-spin" /> : <RotateCw className="h-4 w-4" />}
          Try again
        </button>
      )}
    </div>
  );
}

const PILL: Record<'good' | 'wait' | 'bad' | 'neutral', string> = {
  good: 'bg-[#1B5E20]/10 text-[#1B5E20]',
  wait: 'bg-yellow/15 text-yellow-ink',
  bad: 'bg-red-50 text-red-700',
  neutral: 'bg-ink/8 text-ink-muted',
};

export function Pill({ tone, children }: { tone: 'good' | 'wait' | 'bad' | 'neutral'; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-chip px-2.5 py-1 text-xs font-semibold ${PILL[tone]}`}>
      {children}
    </span>
  );
}
