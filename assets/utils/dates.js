/**
 * NovaCRM Date, Quarter, & SLA Utilities
 * Provides deterministic date parsing, overdue detection, business-day math, and quarter bucketing.
 */

const MS_PER_DAY = 86400000;

export function toUtcDay(input) {
  if (!input) return null;
  const str = String(input).trim();
  const iso = /^\d{4}-\d{2}-\d{2}$/.test(str) ? `${str}T00:00:00Z` : str;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function diffDays(fromDate, toDate) {
  const a = toUtcDay(fromDate);
  const b = toUtcDay(toDate);
  if (!a || !b) return null;
  return Math.round((b.getTime() - a.getTime()) / MS_PER_DAY);
}

export function isOverdue(dueDate, referenceDate = new Date()) {
  const diff = diffDays(referenceDate, dueDate);
  return diff !== null && diff < 0;
}

export function isDueWithin(dueDate, days = 7, referenceDate = new Date()) {
  const diff = diffDays(referenceDate, dueDate);
  return diff !== null && diff >= 0 && diff <= days;
}

export function getQuarter(dateInput) {
  const d = toUtcDay(dateInput);
  if (!d) return '';
  const q = Math.floor(d.getUTCMonth() / 3) + 1;
  return `Q${q} ${d.getUTCFullYear()}`;
}

export function addBusinessDays(startInput, businessDays) {
  const d = toUtcDay(startInput);
  if (!d) return null;
  let remaining = Math.max(0, Math.floor(Number(businessDays) || 0));
  const cur = new Date(d.getTime());
  while (remaining > 0) {
    cur.setUTCDate(cur.getUTCDate() + 1);
    const day = cur.getUTCDay();
    if (day !== 0 && day !== 6) remaining--;
  }
  return cur.toISOString().slice(0, 10);
}

export function isWithinRange(dateInput, startInput, endInput) {
  const target = toUtcDay(dateInput);
  if (!target) return false;
  const start = startInput ? toUtcDay(startInput) : null;
  const end = endInput ? toUtcDay(endInput) : null;
  if (start && target < start) return false;
  if (end && target > end) return false;
  return true;
}
