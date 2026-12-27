'use client';

import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { storeApi, errorMessage } from '@/lib/store/client';
import { FIELD, BTN_PRIMARY, CARD, LABEL } from '@/components/store/ui/styles';
import { Notice } from '@/components/store/ui/Notice';
import { LIMITS } from '@/lib/store/limits';
import { phoneProblem } from '@/lib/store/account-rules';

// Name and phone. A blank phone removes it. (The email and password have their own cards,
// because they ask for the password and change how you sign in.)
export default function ProfileCard() {
  const { customer, setCustomer } = useAuth();
  const [name, setName] = useState(customer?.name ?? '');
  const [phone, setPhone] = useState(customer?.phone ?? '');
  const [day, setDay] = useState(''); // "YYYY-MM-DD" from the date box; only the day is kept
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);
  if (!customer) return null;

  const changed = name.trim() !== customer.name || phone.trim() !== (customer.phone ?? '') || !!day;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !changed) return;
    const bad = phoneProblem(phone);
    if (bad) {
      setNote({ tone: 'error', text: bad });
      return;
    }
    setBusy(true);
    setNote(null);
    try {
      const updated = await storeApi.updateProfile({
        name: name.trim(),
        phone: phone.trim(),
        ...(day ? { birthday: day.slice(5) } : {}),
      });
      setDay('');
      setCustomer(updated);
      setName(updated.name);
      setPhone(updated.phone ?? '');
      setNote({ tone: 'success', text: 'Saved.' });
    } catch (err) {
      setNote({
        tone: 'error',
        text: errorMessage(err, 'We could not save your details. Please try again.'),
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={save} className={CARD} aria-labelledby="profile-title">
      <h2 id="profile-title" className="text-title">
        Your details
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-name" className={LABEL}>
            Full name
          </label>
          <input
            id="profile-name"
            required
            maxLength={LIMITS.name}
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="profile-phone" className={LABEL}>
            Phone <span className="text-ink-muted">(optional)</span>
          </label>
          <input
            id="profile-phone"
            type="tel"
            maxLength={LIMITS.phone}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoComplete="tel"
            className={FIELD}
          />
        </div>
        <div>
          <label htmlFor="profile-birthday" className={LABEL}>
            Birthday
          </label>
          {customer.birthday ? (
            <p className="py-2.5 text-note text-ink">
              {new Date(`2000-${customer.birthday}T00:00:00`).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'long',
              })}
            </p>
          ) : (
            <>
              <input
                id="profile-birthday"
                type="date"
                value={day}
                onChange={(e) => setDay(e.target.value)}
                className={FIELD}
              />
              <p className="mt-1 text-note text-ink-muted">
                Club members get bonus coins on the day. It can be set once.
              </p>
            </>
          )}
        </div>
      </div>
      {note && (
        <Notice tone={note.tone} className="mt-4">
          {note.text}
        </Notice>
      )}
      <button
        type="submit"
        disabled={busy || !changed || !name.trim()}
        className={`${BTN_PRIMARY} mt-4`}
      >
        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        Save changes
      </button>
    </form>
  );
}
