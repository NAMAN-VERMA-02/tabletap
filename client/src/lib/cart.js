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

export function calculateCartTotals(lines, taxPercent = 0) {
  const count = lines.reduce((s, l) => s + l.qty, 0);
  const subtotal = Math.round(lines.reduce((s, l) => s + l.price * l.qty, 0) * 100) / 100;
  const tax = Math.round(subtotal * taxPercent) / 100;
  return { count, subtotal, tax, total: Math.round((subtotal + tax) * 100) / 100 };
}
