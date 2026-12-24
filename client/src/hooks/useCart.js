import { useEffect, useMemo, useState } from 'react';
import { readJSON, writeJSON } from '../lib/storage';
import { setCartQty, syncCartWithMenu, calculateCartTotals } from '../lib/cart';

// Cart per table, saved in localStorage so a refresh doesn't empty it.
// Prices here are only for display; the server recalculates the real bill.
export default function useCart(qrToken, taxPercent = 0) {
  const key = `tabletap:cart:${qrToken}`;
  const [lines, setLines] = useState(() => readJSON(key, []));

  useEffect(() => writeJSON(key, lines), [key, lines]);

  const qtyOf = (id) => lines.find((l) => l.menuItem === id)?.qty || 0;

  const setQty = (item, qty) => setLines((prev) => setCartQty(prev, item, qty));

  const setNote = (id, note) => setLines((prev) => prev.map((l) => (l.menuItem === id ? { ...l, note } : l)));

  const removeByIds = (ids) => setLines((prev) => prev.filter((l) => !ids.includes(l.menuItem)));

  // Drop dishes that are no longer on the menu and refresh prices/names.
  const syncWithMenu = (items) => setLines((prev) => syncCartWithMenu(prev, items));

  const clear = () => setLines([]);

  const totals = useMemo(() => calculateCartTotals(lines, taxPercent), [lines, taxPercent]);

  return { lines, qtyOf, setQty, setNote, removeByIds, syncWithMenu, clear, ...totals };
}
