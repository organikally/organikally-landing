'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import AddressFields, { addressGaps, goToGap } from '@/components/store/AddressFields';
import { BTN_PRIMARY, BTN_SECONDARY } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import { errorMessage } from '@/lib/store/client';
import { fillFromPincode } from '@/lib/store/address-check';
import { usePincodePlace } from '@/lib/store/use-pincode-place';
import type { Address } from '@/lib/store/types';

export const EMPTY_ADDRESS: Address = {
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
};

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
  const [form, setForm] = useState<Address>({
    ...EMPTY_ADDRESS,
    ...initial,
    line2: initial.line2 ?? '',
  });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const prefix = `addr-${initial.id ?? 'new'}`;
  const place = usePincodePlace(form.pincode.trim(), (found) =>
    setForm((f) => fillFromPincode(f, found)),
  );
  const gaps = addressGaps(form, place);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (Object.keys(gaps).length > 0) {
      setTried(true);
      goToGap(prefix, gaps);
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

  return (
    <form
      onSubmit={submit}
      noValidate
      className="grid grid-cols-1 gap-x-4 gap-y-6 rounded-2xl bg-market-ground p-4 sm:grid-cols-2 md:p-6"
    >
      <AddressFields
        prefix={prefix}
        value={form}
        onField={(k, v) => setForm((f) => ({ ...f, [k]: v }))}
        problems={tried ? gaps : {}}
      />
      {error && (
        <Notice tone="error" className="sm:col-span-2">
          {error}
        </Notice>
      )}
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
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
