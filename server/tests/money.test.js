const { round2, priceOrder } = require('../src/utils/money');

describe('money rounding and order pricing', () => {
  it('avoids floating-point and negative-zero drift in round2', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
    expect(round2(2.135)).toBe(2.14);
    expect(round2(-0.001)).toBe(0);
    expect(Object.is(round2(-0.001), -0)).toBe(false);
    expect(round2(-2.135)).toBe(-2.14);
  });

  it('rounds half-cent tax values up identically to the client cart', () => {
    for (const [lines, taxPercent, expected] of [
      [[{ price: 42.7, qty: 1 }], 5, { subtotal: 42.7, tax: 2.14, total: 44.84 }],
      [[{ price: 12.3, qty: 1 }], 5, { subtotal: 12.3, tax: 0.62, total: 12.92 }],
      [[{ price: 12.34, qty: 1 }], 7.25, { subtotal: 12.34, tax: 0.89, total: 13.23 }],
      [[{ price: 10.99, qty: 3 }], 5, { subtotal: 32.97, tax: 1.65, total: 34.62 }],
      [[{ price: 0.1, qty: 1 }, { price: 0.2, qty: 1 }], 5, { subtotal: 0.3, tax: 0.02, total: 0.32 }],
      [[{ price: 10.99, qty: 1 }], 0, { subtotal: 10.99, tax: 0, total: 10.99 }],
    ]) {
      expect(priceOrder(lines, taxPercent)).toEqual(expected);
    }
  });
});
