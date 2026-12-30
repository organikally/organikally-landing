'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { storeApi, errorMessage } from '@/lib/store/client';
import { FIELD, BTN_PRIMARY, BTN_SECONDARY, CARD, LABEL } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import PasswordInput from '@/components/store/ui/PasswordInput';
import { LIMITS } from '@/lib/store/limits';
import { endSentence, looksLikeEmail, passwordOk, PASSWORD_HELP } from '@/lib/store/account-rules';

type Note = { tone: 'success' | 'error'; text: string } | null;

// Password and email. Both ask for the current password. A new password signs out your
// other devices (this one stays signed in). A new email changes only after the link sent to
// the new address is opened, and then every device signs in again.
export default function SignInDetailsCard() {
  const { customer, replaceToken } = useAuth();
  const [open, setOpen] = useState<'password' | 'email' | null>(null);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwNote, setPwNote] = useState<Note>(null);

  const [emailPw, setEmailPw] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [emBusy, setEmBusy] = useState(false);
  const [emNote, setEmNote] = useState<Note>(null);

  if (!customer) return null;

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwBusy) return;
    if (!passwordOk(next)) {
      setPwNote({ tone: 'error', text: `The new password is too weak. ${PASSWORD_HELP}` });
      return;
    }
    if (next === current) {
      setPwNote({ tone: 'error', text: 'Choose a password you have not just used.' });
      return;
    }
    setPwBusy(true);
    setPwNote(null);
    try {
      const res = await storeApi.changePassword({ current_password: current, new_password: next });
      // Every session ended on the server; this device gets a fresh one so you stay signed in.
      if (res.access_token) replaceToken(res.access_token);
      setCurrent('');
      setNext('');
      setPwNote({
        tone: 'success',
        text: res.detail || 'Password updated. Other devices have been signed out.',
      });
      setOpen(null);
    } catch (err) {
      setPwNote({
        tone: 'error',
        text: errorMessage(err, 'We could not change your password. Please try again.'),
      });
    } finally {
      setPwBusy(false);
    }
  };

  const changeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (emBusy) return;
    if (!looksLikeEmail(newEmail)) {
      setEmNote({ tone: 'error', text: 'Enter a valid email address.' });
      return;
    }
    setEmBusy(true);
    setEmNote(null);
    try {
      const res = await storeApi.changeEmail({ password: emailPw, new_email: newEmail.trim() });
      setEmailPw('');
      setEmNote({
        tone: 'success',
        text: `${endSentence(res.detail || 'We sent a confirmation link to the new address.')} Your email stays ${customer.email} until you open it.`,
      });
      setNewEmail('');
      setOpen(null);
    } catch (err) {
      setEmNote({
        tone: 'error',
        text: errorMessage(err, 'We could not start the change. Please try again.'),
      });
    } finally {
      setEmBusy(false);
    }
  };

  return (
    <section id="sign-in-details" className={`${CARD} scroll-mt-28`} aria-labelledby="signin-title">
      <h2 id="signin-title" className="text-title">
        Sign-in details
      </h2>

      {customer.pending_email && (
        <Notice tone="info" className="mt-4">
          We sent a confirmation link to <strong>{customer.pending_email}</strong>. Your email
          changes once you open it.
        </Notice>
      )}

      <div className="mt-4 divide-y divide-line">
        <div className="py-4 first:pt-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-ink">Password</p>
              <p className="text-note text-ink-muted">
                Changing it signs you out on your other devices.
              </p>
            </div>
            {open !== 'password' && (
              <button
                type="button"
                onClick={() => {
                  setOpen('password');
                  setPwNote(null);
                }}
                className={BTN_SECONDARY}
              >
                Change password
              </button>
            )}
          </div>
          {pwNote && open !== 'password' && (
            <Notice tone={pwNote.tone} className="mt-3">
              {pwNote.text}
            </Notice>
          )}
          {open === 'password' && (
            <form onSubmit={changePassword} className="mt-4 grid gap-3 sm:max-w-md">
              <div>
                <label htmlFor="cp-current" className={LABEL}>
                  Current password
                </label>
                <PasswordInput
                  id="cp-current"
                  autoComplete="current-password"
                  required
                  maxLength={LIMITS.password}
                  value={current}
                  onChange={(e) => setCurrent(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="cp-new" className={LABEL}>
                  New password
                </label>
                <PasswordInput
                  id="cp-new"
                  autoComplete="new-password"
                  required
                  maxLength={LIMITS.password}
                  value={next}
                  onChange={(e) => setNext(e.target.value)}
                />
                <p className="mt-1.5 text-note text-ink-muted">{PASSWORD_HELP}</p>
              </div>
              {pwNote && <Notice tone={pwNote.tone}>{pwNote.text}</Notice>}
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={pwBusy || !current || !next}
                  className={BTN_PRIMARY}
                >
                  {pwBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Update password
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(null);
                    setCurrent('');
                    setNext('');
                    setPwNote(null);
                  }}
                  disabled={pwBusy}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="py-4 last:pb-0">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-ink">Email</p>
              <p className="break-all text-note text-ink-muted">{customer.email || 'None yet'}</p>
            </div>
            {open !== 'email' && (
              <button
                type="button"
                onClick={() => {
                  setOpen('email');
                  setEmNote(null);
                }}
                className={BTN_SECONDARY}
              >
                Change email
              </button>
            )}
          </div>
          {emNote && open !== 'email' && (
            <Notice tone={emNote.tone} className="mt-3">
              {emNote.text}
            </Notice>
          )}
          {open === 'email' && (
            <form onSubmit={changeEmail} className="mt-4 grid gap-3 sm:max-w-md">
              <p className="text-note text-ink-muted">
                We send a link to the new address. Your email changes only when you open it, and
                then you sign in again everywhere.
              </p>
              <div>
                <label htmlFor="ce-new" className={LABEL}>
                  New email
                </label>
                <input
                  id="ce-new"
                  type="email"
                  autoComplete="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className={FIELD}
                />
              </div>
              <div>
                <label htmlFor="ce-pw" className={LABEL}>
                  Your password
                </label>
                <PasswordInput
                  id="ce-pw"
                  autoComplete="current-password"
                  required
                  maxLength={LIMITS.password}
                  value={emailPw}
                  onChange={(e) => setEmailPw(e.target.value)}
                />
              </div>
              {emNote && <Notice tone={emNote.tone}>{emNote.text}</Notice>}
              <div className="flex flex-wrap gap-3">
                <button
                  type="submit"
                  disabled={emBusy || !newEmail || !emailPw}
                  className={BTN_PRIMARY}
                >
                  {emBusy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  Send confirmation link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(null);
                    setEmailPw('');
                    setNewEmail('');
                    setEmNote(null);
                  }}
                  disabled={emBusy}
                  className={BTN_SECONDARY}
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
