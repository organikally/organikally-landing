'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Loader2, Plus, Trash2, Pencil, Package, LogOut, BadgeCheck, Undo2, LifeBuoy, Bell, Crown } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { storeApi, ApiError } from '@/lib/store/client';
import { Notice } from '@/components/store/ui/Notice';
import { LIMITS } from '@/lib/store/limits';
import VerifyEmailNotice from '@/components/store/VerifyEmailNotice';
import AddressForm from './AddressForm';
import ProfileCard from './ProfileCard';
import SignInDetailsCard from './SignInDetailsCard';
import DataAndClosingCard from './DataAndClosingCard';
import type { Address } from '@/lib/store/types';

export default function AccountView({ privacyDays = 30 }: { privacyDays?: number }) {
  const { customer, setCustomer, refresh, logout } = useAuth();
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!customer) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-ink-faint" />
      </div>
    );
  }

  const addresses = customer.addresses ?? [];
  const addressBookFull = addresses.length >= LIMITS.savedAddresses;

  // The form shows its own error and stays open when these throw.
  const addAddress = async (address: Address) => {
    setCustomer(await storeApi.addAddress(address));
    setAdding(false);
  };

  const editAddress = async (id: string, address: Address) => {
    const { id: _ignored, is_default: _default, ...fields } = address;
    void _ignored;
    void _default;
    setCustomer(await storeApi.updateAddress(id, fields));
    setEditingId(null);
  };

  const remove = async (id?: string) => {
    if (!id || rowBusy) return;
    setListError(null);
    setRowBusy(id);
    try {
      setCustomer(await storeApi.deleteAddress(id));
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : 'We could not delete that address. Please try again.');
    } finally {
      setRowBusy(null);
    }
  };

  const makeDefault = async (id?: string) => {
    if (!id || rowBusy) return;
    setListError(null);
    setRowBusy(id);
    try {
      setCustomer(await storeApi.updateAddress(id, { is_default: true }));
    } catch (err) {
      setListError(err instanceof ApiError ? err.message : 'We could not change your default address. Please try again.');
    } finally {
      setRowBusy(null);
    }
  };

  const doLogout = async () => {
    await logout();
    router.replace('/store/');
  };

  return (
    <div className="mx-auto max-w-container px-5 pb-24 pt-8 md:px-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="t-headline font-semibold text-ink">Hi, {customer.name.split(' ')[0]}</h1>
          <p className="mt-1 flex items-center gap-2 text-ink-muted">
            {customer.email}
            {customer.email_verified && (
              <span className="inline-flex items-center gap-1 text-sm text-[#1B5E20]">
                <BadgeCheck className="h-4 w-4" /> verified
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={doLogout}
          className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-5 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>

      <VerifyEmailNotice className="mt-6" />

      <nav aria-label="Your account" className="mt-8 grid gap-3 sm:grid-cols-2">
        {[
          { href: '/store/orders/', Icon: Package, title: 'Your orders', sub: 'Track, pay, cancel, invoices' },
          { href: '/store/returns/', Icon: Undo2, title: 'Returns and replacements', sub: 'Your requests and their progress' },
          { href: '/store/support/', Icon: LifeBuoy, title: 'Help and support', sub: 'Ask us anything, see replies' },
          { href: '/store/membership/', Icon: Crown, title: 'Organikally Club', sub: 'Membership and coins' },
          { href: '/store/account/notifications/', Icon: Bell, title: 'Notifications', sub: 'Choose what we send you' },
        ].map(({ href, Icon, title, sub }) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-4 rounded-card border border-line bg-surface p-5 transition hover:border-ink/25"
          >
            <Icon className="h-5 w-5 shrink-0 text-yellow-deep" aria-hidden="true" />
            <span className="min-w-0">
              <span className="block font-semibold text-ink">{title}</span>
              <span className="block text-sm text-ink-faint">{sub}</span>
            </span>
          </Link>
        ))}
      </nav>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <ProfileCard />
        <SignInDetailsCard />
      </div>

      {/* Saved addresses */}
      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="t-subtitle font-semibold text-ink">Saved addresses</h2>
          {!adding && !addressBookFull && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setAdding(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface"
            >
              <Plus className="h-4 w-4" /> Add
            </button>
          )}
        </div>

        {listError && (
          <Notice tone="error" className="mt-4">
            {listError}
          </Notice>
        )}

        {addressBookFull && (
          <Notice tone="info" className="mt-4">
            You have saved {LIMITS.savedAddresses} addresses, the most we can keep. Delete one to add another.
          </Notice>
        )}

        {addresses.length === 0 && !adding && (
          <p className="mt-4 text-ink-muted">No saved addresses yet.</p>
        )}

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {addresses.map((a) =>
            editingId && editingId === a.id ? (
              <div key={a.id} className="sm:col-span-2">
                <AddressForm
                  initial={a}
                  submitLabel="Save changes"
                  onSubmit={(address) => editAddress(a.id as string, address)}
                  onCancel={() => setEditingId(null)}
                />
              </div>
            ) : (
            <div key={a.id} className="rounded-card border border-line p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold text-ink">
                  {a.name}
                  {a.is_default && (
                    <span className="ml-2 rounded-chip bg-yellow/15 px-2 py-0.5 text-xs font-semibold text-yellow-ink">
                      Default
                    </span>
                  )}
                </p>
                <span className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setAdding(false);
                      setEditingId(a.id ?? null);
                    }}
                    disabled={rowBusy !== null}
                    aria-label={`Edit address for ${a.name}`}
                    className="rounded-full p-1.5 text-ink-faint transition hover:text-ink"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(a.id)}
                    disabled={rowBusy !== null}
                    aria-label={`Delete address for ${a.name}`}
                    className="rounded-full p-1.5 text-ink-faint transition hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                {a.line1}
                {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} — {a.pincode}
              </p>
              <p className="text-sm text-ink-faint">{a.phone}</p>
              {!a.is_default && (
                <button
                  type="button"
                  onClick={() => makeDefault(a.id)}
                  disabled={rowBusy !== null}
                  className="mt-3 text-sm font-semibold text-yellow-ink hover:text-ink disabled:opacity-50"
                >
                  Make default
                </button>
              )}
            </div>
            ),
          )}
        </div>

        {adding && (
          <div className="mt-5">
            <AddressForm submitLabel="Save address" onSubmit={addAddress} onCancel={() => setAdding(false)} />
          </div>
        )}
      </section>

      <div className="mt-12">
        <DataAndClosingCard days={privacyDays} />
      </div>
    </div>
  );
}
