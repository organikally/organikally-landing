'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { FIELD, BTN_PRIMARY, BTN_SECONDARY } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import { errorMessage } from '@/lib/store/client';
import { LIMITS } from '@/lib/store/limits';
import type { Address } from '@/lib/store/types';

type TextField = 'name' | 'phone' | 'line1' | 'line2' | 'city' | 'state' | 'pincode';

export const EMPTY_ADDRESS: Address = { name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' };

// One form for adding and for editing a saved address. Every field the server accepts is
// here, so an edit can fix any of them (a mistyped pincode, a changed phone number).
export default function AddressForm({
  initial = EMPTY_ADDRESS,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: Address;
  submitLabel: string;
  onSubmit: (address: Address) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<Address>({ ...EMPTY_ADDRESS, ...initial, line2: initial.line2 ?? '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: TextField, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (form.pincode.length !== 6) {
      setError('A pincode has 6 digits.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        ...form,
        name: form.name.trim(),
        phone: form.phone.trim(),
        line1: form.line1.trim(),
        line2: form.line2?.trim() || null,
        city: form.city.trim(),
        state: form.state.trim(),
      });
    } catch (err) {
      setError(errorMessage(err, 'We could not save the address. Please try again.'));
      setBusy(false);
    }
  };

  const id = (k: string) => `addr-${initial.id ?? 'new'}-${k}`;
  return (
    <form onSubmit={submit} className="grid grid-cols-1 gap-3 rounded-card border border-line bg-surface p-5 sm:grid-cols-2">
      <input id={id('name')} aria-label="Full name" placeholder="Full name" maxLength={LIMITS.name} value={form.name} onChange={(e) => set('name', e.target.value)} className={FIELD} required />
      <input id={id('phone')} aria-label="Phone" placeholder="Phone" inputMode="tel" maxLength={LIMITS.phone} value={form.phone} onChange={(e) => set('phone', e.target.value)} className={FIELD} required />
      <input id={id('line1')} aria-label="Address line 1" placeholder="Address line 1" maxLength={LIMITS.addressLine} value={form.line1} onChange={(e) => set('line1', e.target.value)} className={`${FIELD} sm:col-span-2`} required />
      <input id={id('line2')} aria-label="Address line 2" placeholder="Address line 2 (optional)" maxLength={LIMITS.addressLine} value={form.line2 ?? ''} onChange={(e) => set('line2', e.target.value)} className={`${FIELD} sm:col-span-2`} />
      <input id={id('city')} aria-label="City" placeholder="City" maxLength={LIMITS.city} value={form.city} onChange={(e) => set('city', e.target.value)} className={FIELD} required />
      <input id={id('state')} aria-label="State" placeholder="State" maxLength={LIMITS.state} value={form.state} onChange={(e) => set('state', e.target.value)} className={FIELD} required />
      <input
        id={id('pincode')}
        aria-label="Pincode"
        placeholder="Pincode"
        inputMode="numeric"
        maxLength={LIMITS.pincode}
        value={form.pincode}
        onChange={(e) => set('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
        className={FIELD}
        required
      />
      {error && (
        <Notice tone="error" className="sm:col-span-2">
          {error}
        </Notice>
      )}
      <div className="flex flex-wrap gap-3 sm:col-span-2">
        <button type="submit" disabled={busy} className={BTN_PRIMARY}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {submitLabel}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className={BTN_SECONDARY}>
          Cancel
        </button>
      </div>
    </form>
  );
}
