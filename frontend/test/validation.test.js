import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { validateCredentials } from '../src/features/auth/validation.js';

const values = { name: '   Alex   ', email: ' Alex@EXAMPLE.com ', password: ' ' + randomUUID() + ' ' };

test('registration trims profile fields and preserves password whitespace', () => {
  assert.deepEqual(validateCredentials(values, true).data,
    { ...values, name: 'Alex', email: 'alex@example.com' });
});

test('invalid registration flags each field and rejects extra input', () => {
  const bad = validateCredentials({ name: '<>', email: 'person@', password: 'small' }, true);
  assert.deepEqual(Object.keys(bad.errors).sort(), ['email', 'name', 'password']);
  for (const password of [' '.repeat(20), 'a'.repeat(129)]) {
    assert.ok(validateCredentials({ ...values, password }, true).errors.password);
  }
  assert.ok(validateCredentials({ ...values, other: true }, true).errors);
});

test('sign-in accepts only email and password', () => {
  const { email, password } = values;
  assert.ok(validateCredentials({ email, password }, false).data);
  assert.ok(validateCredentials({ email, password: '' }, false).errors.password);
  assert.ok(validateCredentials(values, false).errors);
});
