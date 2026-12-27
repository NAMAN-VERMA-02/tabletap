import assert from 'node:assert/strict';
import { test } from 'node:test';
import { setCartQty, syncCartWithMenu, calculateCartTotals } from './cart.js';

const naan = { _id: 'a', name: 'Naan', price: 10.99, isVeg: true };
const rice = { _id: 'b', name: 'Rice', price: 5.50, isVeg: true };

const line = (item, qty = 1, note = '') => ({
  menuItem: item._id,
  name: item.name,
  price: item.price,
  isVeg: item.isVeg,
  qty,
  note,
});

test('a new dish starts with one portion', () => {
  assert.deepEqual(setCartQty([], naan, 3), [line(naan)]);
});

test('an existing dish cannot exceed 20 portions', () => {
  const lines = [line(naan, 2, 'Less spicy'), line(rice)];
  assert.deepEqual(setCartQty(lines, naan, 25), [
    line(naan, 20, 'Less spicy'),
    line(rice),
  ]);
  assert.equal(lines[0].qty, 2);
});

test('zero or negative quantity removes only the selected dish', () => {
  const lines = [line(naan), line(rice)];
  assert.deepEqual(setCartQty(lines, naan, 0), [line(rice)]);
  assert.deepEqual(setCartQty(lines, naan, -1), [line(rice)]);
});

test('cart totals round tax and total to two decimal places', () => {
  assert.deepEqual(calculateCartTotals([line(naan, 3)], 5), {
    count: 3,
    subtotal: 32.97,
    tax: 1.65,
    total: 34.62,
  });
});

test('cart totals preserve the existing half-cent rounding across edge cases', () => {
  for (const [lines, taxPercent, expected] of [
    [[{ price: 42.7, qty: 1 }], 5, { count: 1, subtotal: 42.7, tax: 2.14, total: 44.84 }],
    [[{ price: 12.3, qty: 1 }], 5, { count: 1, subtotal: 12.3, tax: 0.62, total: 12.92 }],
    [[{ price: 12.34, qty: 1 }], 7.25, { count: 1, subtotal: 12.34, tax: 0.89, total: 13.23 }],
    [[{ price: 0.1, qty: 1 }, { price: 0.2, qty: 1 }], 5, { count: 2, subtotal: 0.3, tax: 0.02, total: 0.32 }],
  ]) {
    assert.deepEqual(calculateCartTotals(lines, taxPercent), expected);
  }
});

test('empty carts and carts without tax have correct totals', () => {
  assert.deepEqual(calculateCartTotals([], 5), {
    count: 0, subtotal: 0, tax: 0, total: 0,
  });
  assert.deepEqual(calculateCartTotals([line(naan)]), {
    count: 1, subtotal: 10.99, tax: 0, total: 10.99,
  });
});

test('sync removes unavailable dishes and refreshes menu details', () => {
  const lines = [line(naan, 3, 'Less spicy'), line(rice)];
  const updated = { ...naan, name: 'Garlic Naan', price: 12.50 };

  assert.deepEqual(syncCartWithMenu(lines, [updated]), [
    line(updated, 3, 'Less spicy'),
  ]);
  assert.equal(lines[0].price, 10.99);
});
