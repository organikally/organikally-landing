'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { FIELD } from './styles';

/** A password box with a button to see what was typed, which saves many failed tries on phones. */
export default function PasswordInput(
  props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'>,
) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <input {...props} type={shown ? 'text' : 'password'} className={`${FIELD} pr-14`} />
      <button
        type="button"
        onClick={() => setShown((v) => !v)}
        aria-label={shown ? 'Hide password' : 'Show password'}
        className="absolute right-1 top-1 flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted transition hover:text-ink"
      >
        <Icon className="h-5 w-5" strokeWidth={1.8} aria-hidden="true" />
      </button>
    </div>
  );
}
