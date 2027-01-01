'use client';

import { useEffect, useState } from 'react';
import { Loader2, Plus, Trash2, Pencil, BadgeCheck } from 'lucide-react';
import { useAuth } from '@/lib/store/auth-context';
import { storeApi, ApiError } from '@/lib/store/client';
import { Notice } from '@/components/store/ui/Notice';
import { LIMITS } from '@/lib/store/limits';
import VerifyEmailNotice from '@/components/store/VerifyEmailNotice';
import AddressForm from './AddressForm';
import ProfileCard from './ProfileCard';
import SignInDetailsCard from './SignInDetailsCard';
import DataAndClosingCard from './DataAndClosingCard';
import AccountShell from './AccountShell';
import OrderRow from './OrderRow';
import { BTN_SECONDARY, CARD } from '@/components/store/ui/styles';
import type { Address, StoreOrderView } from '@/lib/store/types';

export default function AccountView({ privacyDays = 30 }: { privacyDays?: number }) {
  const { customer, setCustomer, refresh } = useAuth();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [rowBusy, setRowBusy] = useState<string | null>(null);
  const [latest, setLatest] = useState<StoreOrderView | null>(null);

  useEffect(() => {
    void refresh();
    // The order they most likely came to look at. Without it the page is still complete.
    storeApi
      .orders({ page: 1, page_size: 1 })
      .then((res) => setLatest(res.items[0] ?? null))
      .catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!customer) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-ink-muted" />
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
      setListError(
        err instanceof ApiError
          ? err.message
          : 'We could not delete that address. Please try again.',
      );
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
      setListError(
        err instanceof ApiError
          ? err.message
          : 'We could not change your default address. Please try again.',
      );
    } finally {
      setRowBusy(null);
    }
  };

  return (
    <AccountShell
      title={`Hi, ${customer.name.split(' ')[0]}`}
      intro={
        <p className="flex flex-wrap items-center gap-x-2">
          <span className="break-all">{customer.email || customer.mobile}</span>
          {customer.email_verified && (
            <span className="inline-flex items-center gap-1 font-semibold text-forest">
              <BadgeCheck className="h-5 w-5" aria-hidden="true" /> Verified
            </span>
          )}
        </p>
      }
    >
      <div className="space-y-6">
        <VerifyEmailNotice />

        {latest && (
          <section aria-labelledby="latest-title">
            <h2 id="latest-title" className="sr-only">
              Your latest order
            </h2>
            <OrderRow order={latest} />
          </section>
        )}

        <section className={CARD} aria-labelledby="addresses-title">
          <div className="flex items-center justify-between gap-4">
            <h2 id="addresses-title" className="text-title">
              Saved addresses
            </h2>
            {!adding && !addressBookFull && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setAdding(true);
                }}
                className={BTN_SECONDARY}
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Add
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
              You have saved {LIMITS.savedAddresses} addresses, the most we can keep. Delete one to
              add another.
            </Notice>
          )}

          {addresses.length === 0 && !adding && (
            <p className="mt-4 text-copy text-ink">
              Add one now, and checkout fills it in for you.
            </p>
          )}

          <div className="mt-6 grid gap-4 empty:hidden sm:grid-cols-2">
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
                <div key={a.id} className="rounded-2xl bg-market-ground p-5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-ink">
                      {a.name}
                      {a.is_default && (
                        <span className="ml-2 rounded-full bg-market-pista px-3 py-1 text-note font-semibold text-forest">
                          Default
                        </span>
                      )}
                    </p>
                    <span className="-mr-2 -mt-2 flex shrink-0 items-center">
                      <button
                        type="button"
                        onClick={() => {
                          setAdding(false);
                          setEditingId(a.id ?? null);
                        }}
                        disabled={rowBusy !== null}
                        aria-label={`Edit address for ${a.name}`}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition hover:bg-white hover:text-ink"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(a.id)}
                        disabled={rowBusy !== null}
                        aria-label={`Delete address for ${a.name}`}
                        className="flex h-10 w-10 items-center justify-center rounded-full text-ink-muted transition hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </span>
                  </div>
                  <p className="mt-1 text-copy text-ink">
                    {a.line1}
                    {a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}
                  </p>
                  <p className="tnum text-copy text-ink-muted">{a.phone}</p>
                  {!a.is_default && (
                    <button
                      type="button"
                      onClick={() => makeDefault(a.id)}
                      disabled={rowBusy !== null}
                      className="mt-3 text-note font-semibold text-yellow-ink underline underline-offset-2 hover:text-ink disabled:opacity-50"
                    >
                      Make default
                    </button>
                  )}
                </div>
              ),
            )}
          </div>

          {adding && (
            <div className="mt-6">
              <AddressForm
                submitLabel="Save address"
                onSubmit={addAddress}
                onCancel={() => setAdding(false)}
              />
            </div>
          )}
        </section>

        <ProfileCard />
        <SignInDetailsCard />
        <DataAndClosingCard days={privacyDays} />
      </div>
    </AccountShell>
  );
}
