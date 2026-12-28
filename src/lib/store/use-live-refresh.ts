'use client';

// Keeps a screen in step with the server without a reload. Used by every page that shows
// something staff, a courier or the bank can change (orders, returns, support, tracking).
//
//   useLiveRefresh(reload, orderRefreshMs(order));
//
// `refresh` runs every `everyMs` while the tab is on screen, and at once when the shopper
// comes back to it (from the bank's app, another tab, or being offline). Nothing runs in a
// hidden tab. `everyMs: null` stops the timer and keeps the "came back" refresh.
// One refresh at a time: a slow answer is never overtaken by a second request.

import { useEffect, useRef } from 'react';

/** Coming back fires several browser events together; they count as one. */
const SAME_RETURN_MS = 2_000;

export function useLiveRefresh(refresh: () => unknown, everyMs: number | null): void {
  const latest = useRef(refresh);
  latest.current = refresh;
  const running = useRef(false);
  const lastRun = useRef(0);

  useEffect(() => {
    lastRun.current = Date.now(); // the page has just loaded its data itself
    const run = async () => {
      if (running.current || document.visibilityState !== 'visible') return;
      running.current = true;
      lastRun.current = Date.now();
      try {
        await latest.current();
      } catch {
        // The screen shows its own message; the next turn tries again.
      } finally {
        running.current = false;
      }
    };
    const cameBack = () => {
      if (Date.now() - lastRun.current > SAME_RETURN_MS) void run();
    };

    const timer = everyMs === null ? null : setInterval(() => void run(), everyMs);
    document.addEventListener('visibilitychange', cameBack);
    window.addEventListener('focus', cameBack);
    window.addEventListener('online', cameBack);
    return () => {
      if (timer) clearInterval(timer);
      document.removeEventListener('visibilitychange', cameBack);
      window.removeEventListener('focus', cameBack);
      window.removeEventListener('online', cameBack);
    };
  }, [everyMs]);
}
