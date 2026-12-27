import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SUPPORT_EMAIL,
  entityLine,
  grievanceLine,
  gstin,
  licenceLine,
  registeredCity,
  supportEmail,
  supportPhone,
} from '../src/lib/legal.ts';
import type { LegalDetails } from '../src/lib/store/types.ts';

const empty: LegalDetails = {
  legal_name: null,
  trade_name: null,
  address: { line1: null, line2: null, city: null, state: null, state_code: null, pincode: null, formatted: null },
  gstin: null,
  fssai: null,
  grievance_officer: { name: null, designation: null, email: null, phone: null },
  support_email: null,
  support_phone: null,
  complete: false,
  missing: ['legal_name'],
};

test('nothing filled in keeps every placeholder', () => {
  assert.equal(supportEmail(empty), DEFAULT_SUPPORT_EMAIL);
  assert.equal(supportPhone(empty), null);
  assert.equal(licenceLine(empty, '[FSSAI placeholder]'), '[FSSAI placeholder]');
  assert.equal(entityLine(empty), null);
  assert.equal(gstin(empty), null);
  assert.equal(grievanceLine(empty), null);
  assert.equal(registeredCity(empty), null);
});

test('the server being unreachable (null) is the same as nothing filled in', () => {
  assert.equal(supportEmail(null), DEFAULT_SUPPORT_EMAIL);
  assert.equal(licenceLine(null, 'ph'), 'ph');
  assert.equal(entityLine(null), null);
});

test('a half-formed answer does not crash', () => {
  const odd = { legal_name: 'X Foods' } as unknown as LegalDetails;
  assert.equal(entityLine(odd), 'X Foods');
  assert.equal(grievanceLine(odd), null);
  assert.equal(registeredCity(odd), null);
});

test('filled details are used, blank strings are not', () => {
  const l: LegalDetails = {
    ...empty,
    legal_name: ' Test Foods Pvt Ltd ',
    address: { ...empty.address, formatted: '1 Mill Road, Indore, Madhya Pradesh 452001', city: 'Indore' },
    gstin: '  ',
    fssai: '12345678901234',
    grievance_officer: { name: 'A. Officer', designation: 'Manager', email: 'g@x.test', phone: null },
    support_email: 'help@x.test',
    support_phone: '+91 98765 43210',
  };
  assert.equal(entityLine(l), 'Test Foods Pvt Ltd, 1 Mill Road, Indore, Madhya Pradesh 452001');
  assert.equal(gstin(l), null);
  assert.equal(licenceLine(l, 'ph'), 'FSSAI Lic. No. 12345678901234');
  assert.equal(grievanceLine(l), 'A. Officer, Manager, g@x.test');
  assert.equal(supportEmail(l), 'help@x.test');
  assert.equal(supportPhone(l), '+91 98765 43210');
  assert.equal(registeredCity(l), 'Indore');
});

test('the trade name stands in when there is no legal name', () => {
  assert.equal(entityLine({ ...empty, trade_name: 'Organikally' }), 'Organikally');
});
