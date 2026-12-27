'use client';

import { useState } from 'react';
import { BellRing, Check } from 'lucide-react';
import { storeApi, ApiError } from '@/lib/store/client';

// Back-in-stock email capture for out-of-stock products (STORE_CONTRACT §5.7).
export default function BackInStockForm({
  productId,
  compact = false,
}: {
  productId: string;
  compact?: boolean;
}) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setState('sending');
    try {
      await storeApi.subscribeStockAlert(productId, email.trim());
      setState('done');
    } catch (err) {
      setState('error');
      setMessage(err instanceof ApiError ? err.message : 'Could not subscribe. Try again.');
    }
  };

  if (state === 'done') {
    return (
      <p className="flex items-center gap-2 text-copy text-ink">
        <Check className="h-4 w-4 text-yellow-deep" /> We&apos;ll email you when it&apos;s back.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className={compact ? 'flex flex-col gap-2' : 'flex flex-col gap-3'}>
      <label htmlFor={`bis-${productId}`} className="sr-only">
        Email for back-in-stock alert
      </label>
      <div className={compact ? 'flex gap-2' : 'flex flex-wrap gap-2'}>
        <input
          id={`bis-${productId}`}
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email me when back"
          className={`min-w-0 flex-1 rounded-full bg-white px-4 text-ink placeholder:text-ink-muted ${compact ? 'border border-line py-2 text-sm' : 'h-12 basis-52 text-copy'}`}
        />
        <button
          type="submit"
          disabled={state === 'sending'}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 font-semibold text-paper transition disabled:opacity-60 ${compact ? 'bg-ink py-2 text-sm hover:bg-ink/90' : 'h-12 grow justify-center bg-forest text-copy hover:bg-forest-deep'}`}
        >
          <BellRing className="h-4 w-4" />
          {compact ? 'Notify' : 'Notify me'}
        </button>
      </div>
      {state === 'error' && <p className="text-xs text-red-700">{message}</p>}
    </form>
  );
}
