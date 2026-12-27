// Round to 2 decimals without floating-point or half-cent drift (e.g. 2.135 -> 2.14).
const round2 = (n) => {
  if (!Number.isFinite(n) || n === 0) return 0;
  const rounded = Math.round(Number((Math.abs(n) * 100).toPrecision(12))) / 100;
  return rounded === 0 ? 0 : Math.sign(n) * rounded;
};

// Works out the bill from trusted (database) prices.
function priceOrder(lines, taxPercent = 0) {
  const subtotal = round2(lines.reduce((sum, l) => sum + l.price * l.qty, 0));
  const tax = round2((subtotal * taxPercent) / 100);
  return { subtotal, tax, total: round2(subtotal + tax) };
}

module.exports = { round2, priceOrder };
