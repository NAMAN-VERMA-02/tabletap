import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { attemptKey, finishAttempt } from './orderAttempt.js';

const naan = { items: [{ menuItem: 'a', qty: 2 }] };

beforeEach(() => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
});

test('a retry of the same order reuses the key the server accepts', () => {
  const key = attemptKey('t1', naan);
  assert.match(key, /^[A-Za-z0-9_-]{8,64}$/);
  assert.equal(attemptKey('t1', naan), key);
});

test('a changed cart, another table or a finished order gets a new key', () => {
  const key = attemptKey('t1', naan);
  assert.notEqual(attemptKey('t2', naan), key);
  assert.notEqual(attemptKey('t1', { items: [{ menuItem: 'a', qty: 3 }] }), key);
  const second = attemptKey('t1', naan);
  finishAttempt('t1');
  assert.notEqual(attemptKey('t1', naan), second);
});

test('an old attempt is not reused: the same meal tomorrow is a new order', () => {
  const key = attemptKey('t1', naan, 0);
  assert.equal(attemptKey('t1', naan, 9 * 60 * 1000), key);
  assert.notEqual(attemptKey('t1', naan, 24 * 60 * 60 * 1000), key);
});

test('still gives a key when storage is blocked', () => {
  globalThis.localStorage = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } };
  assert.match(attemptKey('t1', naan), /^[a-f0-9]{32}$/);
});
