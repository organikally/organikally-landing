import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addressClash, fillFromPincode } from '../src/lib/store/address-check.ts';
import { emailSuggestion } from '../src/lib/store/account-rules.ts';
import type { Address, PincodePlace } from '../src/lib/store/types.ts';

const faridabad: PincodePlace = {
  city: 'Faridabad',
  state: 'Haryana',
  states: ['Haryana'],
  wrong_cities: ['delhi', 'gurgaon', 'gurugram', 'new delhi', 'noida'],
};
const base: Address = {
  name: 'Asha Verma',
  phone: '9990001111',
  line1: '12 Lotus Apartments',
  line2: '',
  city: 'Faridabad',
  state: 'Haryana',
  pincode: '121005',
};

test('an ordinary address passes', () => {
  assert.deepEqual(addressClash(base, faridabad), {});
  assert.deepEqual(addressClash({ ...base, city: 'Ballabgarh' }, faridabad), {});
  assert.deepEqual(addressClash({ ...base, state: 'HR' }, faridabad), {});
  assert.deepEqual(addressClash({ ...base, line1: 'Rose Villa', line2: 'Near the metro' }), {});
});

test('the first real order would have been stopped', () => {
  const wrong = addressClash(
    { ...base, line1: 'Gurugram, Haryana, India 121005', city: 'Gurugram' },
    faridabad,
  );
  assert.equal(wrong.city, 'Pincode 121005 is in Faridabad, not Gurugram.');
  assert.match(wrong.line1 ?? '', /house number/);
  assert.match(addressClash({ ...base, state: 'Punjab' }, faridabad).state ?? '', /Haryana/);
});

test('the pincode fills in the city and state, and keeps a place it does not know', () => {
  assert.equal(fillFromPincode({ ...base, city: '', state: '' }, faridabad).state, 'Haryana');
  assert.equal(fillFromPincode({ ...base, city: 'Gurugram' }, faridabad).city, 'Faridabad');
  assert.equal(fillFromPincode({ ...base, city: 'Ballabgarh' }, faridabad).city, 'Ballabgarh');
});

test('common email slips get a suggestion and real addresses do not', () => {
  assert.equal(emailSuggestion('asha@gmial.com'), 'asha@gmail.com');
  assert.equal(emailSuggestion('asha@gmail.con'), 'asha@gmail.com');
  assert.equal(emailSuggestion('asha@yaho.com'), 'asha@yahoo.com');
  assert.equal(emailSuggestion('asha@company.con'), 'asha@company.com');
  for (const fine of ['asha@gmail.com', 'a@yahoo.co.in', 'a@mail.com', 'a@company.in', 'asha'])
    assert.equal(emailSuggestion(fine), null, fine);
});
