'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Download, Loader2 } from 'lucide-react';
import { storeApi, errorMessage } from '@/lib/store/client';
import { FIELD, BTN_SECONDARY, CARD } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import PasswordInput from '@/components/store/ui/PasswordInput';
import ConfirmDialog from '@/components/store/ui/ConfirmDialog';
import { LIMITS } from '@/lib/store/limits';
import { CLOSE_WORD, closeConfirmed } from '@/lib/store/account-rules';

// A copy of your data, and closing your account. Closing is two steps: the request switches
// sign-in off straight away; our team then erases the personal details. Orders and GST
// invoices are kept as long as tax law requires.
export default function DataAndClosingCard({ days }: { days: number }) {
  const router = useRouter();
  const [exporting, setExporting] = useState(false);
  const [exportNote, setExportNote] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null,
  );

  const [closing, setClosing] = useState(false);
  const [typed, setTyped] = useState('');
  const [password, setPassword] = useState('');
  const [closeBusy, setCloseBusy] = useState(false);
  const [closeError, setCloseError] = useState<string | null>(null);

  const download = async () => {
    if (exporting) return;
    setExporting(true);
    setExportNote(null);
    try {
      const data = await storeApi.exportMyData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-organikally-data.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setExportNote({ tone: 'success', text: 'Your data has been downloaded as a file.' });
    } catch (err) {
      setExportNote({
        tone: 'error',
        text: errorMessage(err, 'We could not prepare your data. Please try again.'),
      });
    } finally {
      setExporting(false);
    }
  };

  const closeAccount = async () => {
    if (closeBusy) return;
    setCloseBusy(true);
    setCloseError(null);
    try {
      const res = await storeApi.requestAccountDeletion({ password });
      // Sign-in is now off and this session is over. The next page says what happens, and
      // clears this device's sign-in once it has opened.
      router.replace(`/store/account/closed/?due=${encodeURIComponent(res.due_at ?? '')}`);
    } catch (err) {
      // A 409 explains what is still open (a paid order not yet delivered, a refund, a return).
      setCloseError(errorMessage(err, 'We could not send your request. Please try again.'));
      setCloseBusy(false);
    }
  };

  return (
    <section className={CARD} aria-labelledby="data-title">
      <h2 id="data-title" className="text-title">
        Your data
      </h2>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-semibold text-ink">Download my data</p>
          <p className="text-note text-ink-muted">
            A file with your details, addresses, orders, returns, reviews and messages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void download()}
          disabled={exporting}
          className={BTN_SECONDARY}
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="h-4 w-4" aria-hidden="true" />
          )}
          Download
        </button>
      </div>
      {exportNote && (
        <Notice tone={exportNote.tone} className="mt-3">
          {exportNote.text}
        </Notice>
      )}

      <div className="mt-6 border-t border-line pt-5">
        <p className="font-semibold text-ink">Close my account</p>
        <p className="mt-1 text-copy text-ink-muted">
          Sign-in is switched off straight away, and we erase your personal details within {days}{' '}
          days. Your orders and GST invoices are kept as long as tax law requires, with the name and
          address printed on them. See our{' '}
          <Link href="/policies/privacy/" className="font-semibold text-yellow-ink hover:text-ink">
            privacy policy
          </Link>
          .
        </p>
        <button
          type="button"
          onClick={() => {
            setClosing(true);
            setCloseError(null);
          }}
          className="mt-4 inline-flex min-h-10 items-center rounded-full border border-red-700/30 px-5 py-1.5 text-note font-semibold text-red-700 transition hover:bg-red-50"
        >
          Close my account
        </button>
      </div>

      <ConfirmDialog
        open={closing}
        title="Close your account?"
        confirmLabel="Close my account"
        cancelLabel="Keep my account"
        danger
        busy={closeBusy}
        confirmDisabled={!closeConfirmed(typed) || !password}
        error={closeError}
        onConfirm={() => void closeAccount()}
        onClose={() => {
          setClosing(false);
          setTyped('');
          setPassword('');
          setCloseError(null);
        }}
      >
        <p>
          You will be signed out everywhere and cannot sign in again. We erase your profile, saved
          addresses and messages. Orders and GST invoices are kept as long as tax law requires. This
          cannot be undone.
        </p>
        <p>
          We cannot close it while a paid order is still on its way, an order is waiting for
          payment, or a refund or return is open.
        </p>
        <div>
          <label htmlFor="close-word" className="mb-2 block text-note font-semibold text-ink">
            Type {CLOSE_WORD} to confirm
          </label>
          <input
            id="close-word"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="close-pw" className="mb-2 block text-note font-semibold text-ink">
            Your password
          </label>
          <PasswordInput
            id="close-pw"
            autoComplete="current-password"
            maxLength={LIMITS.password}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
      </ConfirmDialog>
    </section>
  );
}
