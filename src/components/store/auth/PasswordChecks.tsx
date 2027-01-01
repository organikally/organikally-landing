import { Check } from 'lucide-react';
import { passwordParts } from '@/lib/store/account-rules';

/** The password rule as two ticks that fill in while typing. */
export default function PasswordChecks({ password }: { password: string }) {
  const { long, mixed } = passwordParts(password);
  const rows = [
    { done: long, text: '8 or more characters' },
    { done: mixed, text: 'Three of: small letter, capital, number, symbol' },
  ];
  return (
    <ul className="mt-2 space-y-1.5">
      {rows.map((r) => (
        <li key={r.text} className={`flex items-center gap-2 text-note ${r.done ? 'text-forest' : 'text-ink-muted'}`}>
          <span
            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
              r.done ? 'border-forest bg-forest text-paper' : 'border-line'
            }`}
          >
            {r.done && <Check className="h-3 w-3" strokeWidth={4} aria-hidden="true" />}
          </span>
          {r.text}
          <span className="sr-only">{r.done ? ', done' : ', not yet'}</span>
        </li>
      ))}
    </ul>
  );
}
