// All dates are handled as "YYYY-MM-DD" strings. Calculations use UTC so the
// server's own time zone never changes the result.

const toIso = (date) => date.toISOString().slice(0, 10);

export function isValidDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  // Rejects impossible dates such as 2026-02-30, which would roll over to March.
  return !Number.isNaN(date.getTime()) && toIso(date) === value && value >= '1900-01-01';
}

export function today(timeZone, now = new Date()) {
  // The "en-CA" locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now);
}

export function reportRange(type, selected) {
  const [year, month] = selected.split('-').map(Number);
  switch (type) {
    case 'daily':
      return { from: selected, to: selected };
    case 'month-to-date':
      return { from: `${selected.slice(0, 7)}-01`, to: selected };
    case 'monthly':
      // The whole previous month. Day 0 means "last day of the month before".
      return {
        from: toIso(new Date(Date.UTC(year, month - 2, 1))),
        to: toIso(new Date(Date.UTC(year, month - 1, 0))),
      };
    default:
      return null;
  }
}
