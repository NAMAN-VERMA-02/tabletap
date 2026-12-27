export function setCartQty(lines, item, qty) {
  if (qty <= 0) return lines.filter((l) => l.menuItem !== item._id);
  const exists = lines.some((l) => l.menuItem === item._id);
  if (exists) return lines.map((l) => (l.menuItem === item._id ? { ...l, qty: Math.min(qty, 20) } : l));
  return [...lines, { menuItem: item._id, name: item.name, price: item.price, isVeg: item.isVeg, qty: 1, note: '' }];
}

export function syncCartWithMenu(lines, items) {
  return lines.flatMap((l) => {
    const m = items.find((i) => i._id === l.menuItem);
    return m ? [{ ...l, name: m.name, price: m.price, isVeg: m.isVeg }] : [];
  });
}

// Round to 2 decimals without floating-point or half-cent drift (e.g. 2.135 -> 2.14).
export function round2(n) {
  if (!Number.isFinite(n) || n === 0) return 0;
  const rounded = Math.round(Number((Math.abs(n) * 100).toPrecision(12))) / 100;
  return rounded === 0 ? 0 : Math.sign(n) * rounded;
}

export function calculateCartTotals(lines, taxPercent = 0) {
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = round2(lines.reduce((s, l) => s + l.price * l.qty, 0));
  const tax = round2((subtotal * taxPercent) / 100);
  return { count, subtotal, tax, total: round2(subtotal + tax) };
}
