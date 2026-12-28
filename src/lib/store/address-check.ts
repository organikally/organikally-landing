// Does a typed address hang together? The server decides (it refuses the same mistakes at
// checkout) and sends what a pincode allows; this points at the box while the form is open.
import { INDIAN_STATES } from './states.ts';
import type { Address, PincodePlace } from './types';

const plain = (text: string | null | undefined) =>
  (text ?? '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export type AddressClash = { line1?: string; city?: string; state?: string };

export function addressClash(a: Address, place?: PincodePlace | null): AddressClash {
  const out: AddressClash = {};
  const pin = a.pincode.trim();

  // Take the place names out of the street box: what is left has to say where the door is.
  const names = [
    ...plain(a.city).split(' '),
    ...plain(a.state).split(' '),
    ...plain(place?.city).split(' '),
    ...plain(place?.state).split(' '),
    'india',
  ];
  const street = plain(a.line1)
    .split(' ')
    .filter((word) => !names.includes(word))
    .join('');
  const hasNumber = /\d/.test(pin ? a.line1.replaceAll(pin, ' ') : a.line1);
  if (a.line1.trim() && !hasNumber) {
    if (street.length < 3) out.line1 = 'Add the flat or house number and the street.';
    else if (!a.line2?.trim())
      out.line1 = 'Add a flat or house number, or a landmark in the next box.';
  }

  if (place) {
    if (place.city && place.wrong_cities.includes(plain(a.city)))
      out.city = `Pincode ${pin} is in ${place.city}, not ${a.city.trim()}.`;
    const listed = INDIAN_STATES.some((name) => name === a.state.trim());
    if (listed && place.states.length > 0 && !place.states.includes(a.state.trim()))
      out.state = `Pincode ${pin} is in ${place.states.slice(0, 2).join(' or ')}, not ${a.state.trim()}.`;
  }
  return out;
}

/** The address with its city and state filled in from the pincode. */
export function fillFromPincode(a: Address, place: PincodePlace): Address {
  const wrongCity = place.wrong_cities.includes(plain(a.city));
  const wrongState = a.state !== '' && !place.states.includes(a.state);
  return {
    ...a,
    city: place.city && (!a.city.trim() || wrongCity) ? place.city : a.city,
    state: place.state && (!a.state || wrongState) ? place.state : a.state,
  };
}
