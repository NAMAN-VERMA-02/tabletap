import { readJSON, writeJSON } from './storage.js';

const REUSE_FOR_MS = 10 * 60 * 1000;

function newKey() {
  // Not randomUUID: browsers hide it on plain http, which is how a phone opens a local dev server.
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

// The Idempotency-Key for an order. Sending the same order again within ten minutes gives the same
// key, so when the reply to the first try got lost the server returns that order instead of cooking
// a second one. It is saved, so it also survives a refresh. A changed cart gets a new key.
export function attemptKey(qrToken, order, now = Date.now()) {
  const slot = `tabletap:attempt:${qrToken}`;
  const body = JSON.stringify(order);
  const last = readJSON(slot, null);
  if (last?.body === body && now - last.at < REUSE_FOR_MS) return last.key;
  const key = newKey();
  writeJSON(slot, { body, key, at: now });
  return key;
}

// Call once the order is confirmed: ordering the same dishes again is then a new order.
export function finishAttempt(qrToken) {
  writeJSON(`tabletap:attempt:${qrToken}`, null);
}
