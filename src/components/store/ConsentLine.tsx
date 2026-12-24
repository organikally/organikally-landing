'use client';

import { useId } from 'react';

const LINK = 'font-semibold text-yellow-ink underline underline-offset-2 hover:text-ink';

// The line the shopper ticks before creating an account or paying: it names the four
// documents, and each opens in a new tab so the shopper does not lose the form.
export default function ConsentLine({
  checked,
  onChange,
  invalid = false,
  action = 'continue',
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  /** Show the box as needing attention (the shopper tried to go on without ticking). */
  invalid?: boolean;
  action?: string;
}) {
  const id = useId();
  return (
    <div>
      <label
        htmlFor={id}
        className={`flex cursor-pointer items-start gap-2.5 text-sm leading-relaxed text-ink-muted ${
          invalid ? 'rounded-chip ring-2 ring-red-300 ring-offset-4 ring-offset-paper' : ''
        }`}
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          aria-invalid={invalid || undefined}
          className="mt-1 h-4 w-4 shrink-0 accent-[#1B5E20]"
        />
        <span>
          I agree to the{' '}
          <a href="/policies/terms/" target="_blank" rel="noopener" className={LINK}>
            Terms
          </a>
          ,{' '}
          <a href="/policies/privacy/" target="_blank" rel="noopener" className={LINK}>
            Privacy Policy
          </a>
          ,{' '}
          <a href="/policies/shipping/" target="_blank" rel="noopener" className={LINK}>
            Shipping policy
          </a>{' '}
          and{' '}
          <a href="/policies/refunds/" target="_blank" rel="noopener" className={LINK}>
            Refund policy
          </a>
          , to {action}.
        </span>
      </label>
      {invalid && (
        <p className="mt-1.5 text-sm text-red-700" role="alert">
          Please tick the box to {action}.
        </p>
      )}
    </div>
  );
}
