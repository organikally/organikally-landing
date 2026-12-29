'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { errorMessage, storeApi } from '@/lib/store/client';
import { ErrorPanel, LoadingBlock, Notice } from '@/components/store/ui/Notice';
import AccountShell from './AccountShell';
import type { NotificationPrefs } from '@/lib/store/types';

// "Offers and news" is listed only when the server reports it (an older server sends none, so
// a switch for it would promise something that does nothing). Cart reminders stay unlisted.
const ROWS: { key: keyof NotificationPrefs; title: string; help: string }[] = [
  {
    key: 'order_updates',
    title: 'App alerts: orders',
    help: 'Alerts in the Organikally phone app for orders, refunds, returns and support replies. They do nothing if you do not use the app.',
  },
  {
    key: 'membership',
    title: 'App alerts: Club membership',
    help: 'Alerts in the Organikally phone app about your Club membership. They do nothing if you do not use the app.',
  },
  {
    key: 'back_in_stock',
    title: 'Back in stock',
    help: 'Tell me when something I wanted is available again.',
  },
  {
    key: 'marketing_emails',
    title: 'Offers and news by email',
    help: 'Now and then we email you about offers and new products. Every email has a link to stop them.',
  },
  {
    key: 'sms_updates',
    title: 'Text messages (SMS)',
    help: 'Delivery updates by SMS, where we offer them.',
  },
  {
    key: 'whatsapp_updates',
    title: 'WhatsApp updates',
    help: 'Delivery updates on WhatsApp. Off unless you switch it on.',
  },
];

export default function NotificationPrefsView() {
  const [prefs, setPrefs] = useState<NotificationPrefs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<Set<string>>(new Set());
  const [saveError, setSaveError] = useState<string | null>(null);
  const alive = useRef(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const p = await storeApi.notificationPrefs();
      if (alive.current) setPrefs(p);
    } catch (e) {
      if (alive.current) setError(errorMessage(e, 'We could not load your settings.'));
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void load();
    return () => {
      alive.current = false;
    };
  }, [load]);

  const toggle = async (key: keyof NotificationPrefs) => {
    if (!prefs || saving.has(key)) return;
    const next = !prefs[key];
    setSaveError(null);
    setPrefs({ ...prefs, [key]: next }); // show the change at once
    setSaving((s) => new Set(s).add(key));
    try {
      const saved = await storeApi.updateNotificationPrefs({ [key]: next });
      if (alive.current) setPrefs(saved);
    } catch (e) {
      // Put the switch back and say why.
      if (alive.current) {
        setPrefs((p) => (p ? { ...p, [key]: !next } : p));
        setSaveError(errorMessage(e, 'We could not save that change. Please try again.'));
      }
    } finally {
      if (alive.current) {
        setSaving((s) => {
          const n = new Set(s);
          n.delete(key);
          return n;
        });
      }
    }
  };

  return (
    <AccountShell
      title="Notifications"
      intro="Emails about your orders, payments and refunds are part of the service, so they are always sent. These switches control the rest."
    >
      {loading ? (
        <LoadingBlock label="Loading your settings" />
      ) : error || !prefs ? (
        <div>
          <ErrorPanel
            message={error ?? 'We could not load your settings.'}
            onRetry={() => void load()}
          />
        </div>
      ) : (
        <div>
          {saveError && (
            <Notice tone="error" className="mb-4">
              {saveError}
            </Notice>
          )}
          <ul className="divide-y divide-line rounded-card bg-white px-6 py-2 md:px-8">
            {/* The older server knows five of these; a row it does not report has no
                effect there, so it is not shown. */}
            {ROWS.filter((r) => typeof prefs[r.key] === 'boolean').map((r) => {
              const on = prefs[r.key];
              const busy = saving.has(r.key);
              return (
                <li key={r.key} className="flex items-center justify-between gap-6 py-5">
                  <div className="min-w-0">
                    <p id={`np-${r.key}`} className="font-semibold text-ink">
                      {r.title}
                    </p>
                    <p className="text-note text-ink-muted">{r.help}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={on}
                    aria-labelledby={`np-${r.key}`}
                    disabled={busy}
                    onClick={() => void toggle(r.key)}
                    className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition disabled:opacity-60 ${
                      on ? 'bg-forest' : 'bg-ink/30'
                    }`}
                  >
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full bg-white shadow-sm transition-transform ${
                        on ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    >
                      {busy && (
                        <Loader2
                          className="h-3 w-3 animate-spin text-ink-muted"
                          aria-hidden="true"
                        />
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </AccountShell>
  );
}
