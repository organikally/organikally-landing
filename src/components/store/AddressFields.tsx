'use client';

import type { ReactNode } from 'react';
import { INDIAN_STATES } from '@/lib/store/states';
import { LIMITS } from '@/lib/store/limits';
import { addressClash } from '@/lib/store/address-check';
import type { Address, PincodePlace } from '@/lib/store/types';

export type AddressTextField = 'name' | 'phone' | 'line1' | 'line2' | 'city' | 'state' | 'pincode';
export type AddressGaps = Partial<Record<AddressTextField, string>>;

/** What is still wrong with a typed address, in the order the form asks for it. */
export function addressGaps(a: Address, place?: PincodePlace | null): AddressGaps {
  const gaps: AddressGaps = {};
  const clash = addressClash(a, place);
  if (a.pincode.trim().length !== 6) gaps.pincode = 'Enter the 6 digit pincode.';
  if (!a.name.trim()) gaps.name = 'Enter the name for the parcel.';
  if (a.phone.replace(/\D/g, '').length < 10) gaps.phone = 'Enter a 10 digit mobile number.';
  if (!a.line1.trim()) gaps.line1 = 'Enter the flat or house number and street.';
  else if (clash.line1) gaps.line1 = clash.line1;
  if (!a.city.trim()) gaps.city = 'Enter the city or town.';
  else if (clash.city) gaps.city = clash.city;
  if (!a.state.trim()) gaps.state = 'Choose the state.';
  else if (clash.state) gaps.state = clash.state;
  return gaps;
}

/** Puts the cursor in the first box that still needs something. */
export function goToGap(prefix: string, gaps: AddressGaps) {
  const first = Object.keys(gaps)[0];
  const box = first ? document.getElementById(`${prefix}-${first}`) : null;
  box?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  box?.focus({ preventScroll: true });
}

/** A labelled box. The label stays put while typing, and the problem shows under the box. */
function Field({
  id,
  label,
  problem,
  className = '',
  children,
}: {
  id: string;
  label: string;
  problem?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-note font-semibold text-ink">
        {label}
      </label>
      {children}
      {problem && (
        <p id={`${id}-problem`} className="mt-2 text-note text-red-700">
          {problem}
        </p>
      )}
    </div>
  );
}

/** The address boxes, the same at checkout and in the account. */
export default function AddressFields({
  prefix,
  value,
  onField,
  problems,
  besidePincode,
}: {
  prefix: string;
  value: Address;
  onField: (field: AddressTextField, text: string) => void;
  problems: AddressGaps;
  /** What to say next to the pincode, such as whether we deliver there. */
  besidePincode?: ReactNode;
}) {
  const box = (k: AddressTextField) => ({
    id: `${prefix}-${k}`,
    value: value[k] ?? '',
    'aria-invalid': problems[k] ? true : undefined,
    'aria-describedby': problems[k] ? `${prefix}-${k}-problem` : undefined,
    className: `h-12 w-full rounded-xl border bg-white px-4 text-copy text-ink outline-none transition focus:border-forest ${
      problems[k] ? 'border-red-600' : 'border-ink/20'
    }`,
  });
  // An address saved before the list existed may spell its state another way: keep it.
  const listed = !value.state || INDIAN_STATES.some((s) => s === value.state);

  return (
    <>
      <Field id={`${prefix}-pincode`} label="Pincode" problem={problems.pincode}>
        <input
          {...box('pincode')}
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={LIMITS.pincode}
          onChange={(e) => onField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
        />
      </Field>
      <div className={`items-center sm:pt-7 ${besidePincode ? 'flex' : 'hidden sm:flex'}`}>
        {besidePincode}
      </div>
      <Field id={`${prefix}-name`} label="Full name" problem={problems.name}>
        <input
          {...box('name')}
          autoComplete="name"
          maxLength={LIMITS.name}
          onChange={(e) => onField('name', e.target.value)}
        />
      </Field>
      <Field id={`${prefix}-phone`} label="Mobile number" problem={problems.phone}>
        <input
          {...box('phone')}
          type="tel"
          autoComplete="tel"
          maxLength={LIMITS.phone}
          onChange={(e) => onField('phone', e.target.value)}
        />
      </Field>
      <Field
        id={`${prefix}-line1`}
        label="Flat or house number, street"
        problem={problems.line1}
        className="sm:col-span-2"
      >
        <input
          {...box('line1')}
          autoComplete="address-line1"
          maxLength={LIMITS.addressLine}
          onChange={(e) => onField('line1', e.target.value)}
        />
      </Field>
      <Field id={`${prefix}-line2`} label="Area or landmark (optional)" className="sm:col-span-2">
        <input
          {...box('line2')}
          autoComplete="address-line2"
          maxLength={LIMITS.addressLine}
          onChange={(e) => onField('line2', e.target.value)}
        />
      </Field>
      <Field id={`${prefix}-city`} label="City or town" problem={problems.city}>
        <input
          {...box('city')}
          autoComplete="address-level2"
          maxLength={LIMITS.city}
          onChange={(e) => onField('city', e.target.value)}
        />
      </Field>
      <Field id={`${prefix}-state`} label="State" problem={problems.state}>
        <select
          {...box('state')}
          autoComplete="address-level1"
          onChange={(e) => onField('state', e.target.value)}
        >
          <option value="">Choose</option>
          {!listed && <option>{value.state}</option>}
          {INDIAN_STATES.map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </Field>
    </>
  );
}
