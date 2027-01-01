'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { ApiError } from '@/lib/store/client';
import { safeNext } from '@/lib/store/safe-next';
import { LIMITS } from '@/lib/store/limits';
import { emailSuggestion, looksLikeEmail, passwordOk, phoneProblem } from '@/lib/store/account-rules';
import StepBar from '@/components/store/ui/StepBar';
import PasswordChecks from './PasswordChecks';
import ConsentLine from '@/components/store/ConsentLine';
import { BTN_PRIMARY, BTN_SECONDARY, FIELD, LABEL, LINK } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import PasswordInput from '@/components/store/ui/PasswordInput';
import AuthShell, { AuthResult } from './AuthShell';

const STEPS = ['About you', 'Password'] as const;

export default function SignupForm() {
  const { signup, isAuthed, ready } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [offersOk, setOffersOk] = useState(false);
  const [needTick, setNeedTick] = useState(false);
  const [accountExists, setAccountExists] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (ready && isAuthed) router.replace(next);
  }, [ready, isAuthed, router, next]);

  const suggested = emailSuggestion(email);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setAccountExists(false);
    if (step === 0) {
      if (!name.trim()) return setError('Write your name.');
      if (!looksLikeEmail(email)) return setError('Write your email address.');
      const phoneWrong = phoneProblem(phone);
      if (phoneWrong) return setError(phoneWrong);
      setStep(1);
      return;
    }
    if (!agreed) {
      setNeedTick(true);
      return;
    }
    if (!passwordOk(password)) {
      setError('Password must be at least 8 characters and mix upper, lower, number or symbol.');
      return;
    }
    setBusy(true);
    try {
      const res = await signup({
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        terms_accepted: agreed,
        ...(offersOk ? { marketing_opt_in: true } : {}),
      });
      if (res.loggedIn) {
        router.replace(next);
      } else {
        // §5.1.1: anti-enumeration 202 — could be "check your email" or "account exists".
        setInfo(res.detail || 'Please check your email to continue.');
      }
    } catch (err) {
      if (
        err instanceof ApiError &&
        err.status === 409 &&
        /already has an account/i.test(err.message)
      ) {
        setAccountExists(true);
      }
      setError(err instanceof ApiError ? err.message : 'Could not create your account.');
    } finally {
      setBusy(false);
    }
  };

  if (info) {
    return (
      <AuthResult
        title="Check your email"
        art="help-postbox"
        next={{ href: `/store/login/?next=${encodeURIComponent(next)}`, label: 'Go to sign in' }}
      >
        <p>{info}</p>
      </AuthResult>
    );
  }

  return (
    <AuthShell
      title="Create your account"
      art="auth-join"
      intro="You carry straight on to where you were."
    >
      <div className="mb-5">
        <StepBar
          steps={STEPS}
          step={step}
          onBack={(n) => {
            setError(null);
            setStep(n);
          }}
        />
      </div>
      {/* Both steps stay in the page, so a password manager sees the email beside the password. */}
      <form onSubmit={submit} className="flex flex-col gap-6" noValidate>
        <div hidden={step !== 0} className="space-y-6">
        <div>
          <label htmlFor="name" className={LABEL}>
            Full name
          </label>
          <input
            id="name"
            type="text"
            autoComplete="name"
            required
            maxLength={LIMITS.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="email" className={LABEL}>
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={FIELD}
          />
          {suggested && (
            <p className="mt-2 text-note text-ink" role="status">
              Did you mean{' '}
              <button type="button" onClick={() => setEmail(suggested)} className={LINK}>
                {suggested}
              </button>
              ?
            </p>
          )}
        </div>
        <div>
          <label htmlFor="phone" className={LABEL}>
            Phone <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            maxLength={LIMITS.phone}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className={FIELD}
          />
        </div>
        </div>
        <div hidden={step !== 1} className="space-y-6">
        <div>
          <label htmlFor="password" className={LABEL}>
            Password
          </label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            required
            maxLength={LIMITS.password}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <PasswordChecks password={password} />
        </div>

        <ConsentLine
          checked={agreed}
          onChange={(v) => {
            setAgreed(v);
            if (v) setNeedTick(false);
          }}
          invalid={needTick && !agreed}
          action="create your account"
        />

        <label className="flex cursor-pointer items-start gap-2.5 text-copy text-ink-muted">
          <input
            type="checkbox"
            checked={offersOk}
            onChange={(e) => setOffersOk(e.target.checked)}
            className="mt-1 h-4 w-4 shrink-0 accent-forest"
          />
          <span>Email me offers and news. You can stop any time.</span>
        </label>

        </div>

        {error && (
          <Notice tone="error">
            <p>{error}</p>
            {accountExists && (
              <p className="mt-1.5">
                <Link
                  href={`/store/login/?next=${encodeURIComponent(next)}`}
                  className="font-semibold underline"
                >
                  Sign in
                </Link>
                {' or '}
                <Link href="/store/forgot-password/" className="font-semibold underline">
                  reset your password
                </Link>
                .
              </p>
            )}
          </Notice>
        )}

        <div className="flex items-center gap-3">
          {step === 1 && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setStep(0);
              }}
              disabled={busy}
              className={`${BTN_SECONDARY} min-h-12`}
            >
              Back
            </button>
          )}
          <button type="submit" disabled={busy} className={`flex-1 ${BTN_PRIMARY}`}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {step === 0 ? 'Continue' : 'Create account'}
          </button>
        </div>
      </form>
      <p className="mt-6 border-t border-line pt-6 text-center text-copy text-ink">
        Already have an account?{' '}
        <Link href={`/store/login/?next=${encodeURIComponent(next)}`} className={LINK}>
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
