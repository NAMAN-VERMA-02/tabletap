// Small timezone helpers built on Intl, so we don't need a date library.

// "2026-10-16" for the given instant, as seen in `timeZone`.
function ymdInTz(date, timeZone) {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

// "+05:30" style UTC offset of `timeZone` at the given instant.
function offsetInTz(date, timeZone) {
  const name = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })
    .formatToParts(date)
    .find((p) => p.type === 'timeZoneName').value; // "GMT+05:30" or "GMT"
  return name === 'GMT' ? '+00:00' : name.slice(3);
}

// Midnight (local to `timeZone`) of the day `daysAgo` days before `now`, as a UTC Date.
function startOfLocalDay(now, timeZone, daysAgo = 0) {
  const shifted = new Date(now.getTime() - daysAgo * 86400000);
  const ymd = ymdInTz(shifted, timeZone);
  return new Date(`${ymd}T00:00:00${offsetInTz(shifted, timeZone)}`);
}

// Every local date from `days - 1` days ago through today, oldest first.
function lastNDays(now, timeZone, days) {
  return Array.from({ length: days }, (_, i) => ymdInTz(new Date(now.getTime() - (days - 1 - i) * 86400000), timeZone));
}

function isValidTimeZone(timeZone) {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

// Find the first instant of the requested calendar day, including zones
// that change offset at midnight. The upper bound also handles skipped days.
function localDayBoundary(ymd, timeZone) {
  const midnight = Date.parse(ymd + 'T00:00:00Z');
  const dates = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  let lo = midnight - 86400000;
  let hi = midnight + 86400000;
  while (lo < hi) {
    const mid = Math.floor((lo + hi) / 2);
    if (dates.format(mid) < ymd) lo = mid + 1;
    else hi = mid;
  }
  return new Date(lo);
}

module.exports = { localDayBoundary, ymdInTz, offsetInTz, startOfLocalDay, lastNDays, isValidTimeZone };
