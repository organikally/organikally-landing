'use client';

import { REOPEN_EVENT } from '@/lib/tracking';

/** The footer link that opens the cookie bar again. Only drawn when counting is set up. */
export default function CookieChoicesLink({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(REOPEN_EVENT))}
      className={className}
    >
      Cookie choices
    </button>
  );
}
