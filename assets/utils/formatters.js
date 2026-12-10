/** NovaCRM display formatters (multi-currency, dates, relative time, percentages, text). */

const SYMBOL_TO_ISO = { '₹': 'INR', '$': 'USD', '€': 'EUR', '£': 'GBP' };
const ISO_TO_SYMBOL = { INR: '₹', USD: '$', EUR: '€', GBP: '£' };
const CURRENCY_LOCALES = { INR: 'en-IN', USD: 'en-US', EUR: 'de-DE', GBP: 'en-GB' };

export function normalizeCurrency(currency = 'USD') {
  const key = String(currency || 'USD').trim();
  if (SYMBOL_TO_ISO[key]) return SYMBOL_TO_ISO[key];
  const upper = key.toUpperCase();
  return CURRENCY_LOCALES[upper] ? upper : 'USD';
}

export function formatCurrency(n, currency = 'USD') {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  const iso = normalizeCurrency(currency);
  const locale = CURRENCY_LOCALES[iso] || 'en-US';
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: iso,
    maximumFractionDigits: 0
  }).format(num);
}

export function formatCompactCurrency(n, currency = 'USD') {
  const num = Number(n);
  if (Number.isNaN(num)) return String(n);
  const iso = normalizeCurrency(currency);
  const sym = ISO_TO_SYMBOL[iso] || '$';
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (iso === 'INR') {
    if (abs >= 1e7) return `${sign}${sym}${(abs / 1e7).toFixed(1)}Cr`;
    if (abs >= 1e5) return `${sign}${sym}${(abs / 1e5).toFixed(1)}L`;
  }
  if (abs >= 1e6) return `${sign}${sym}${(abs / 1e6).toFixed(1)}M`;
  if (abs >= 1e3) return `${sign}${sym}${(abs / 1e3).toFixed(1)}K`;
  return `${sign}${sym}${Math.round(abs)}`;
}

export function formatDate(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return String(iso);
  }
}

export function formatRelativeTime(iso, nowInput = new Date()) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  const diffSec = Math.max(0, Math.floor((new Date(nowInput).getTime() - date.getTime()) / 1000));
  if (diffSec < 60) return 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? '' : 's'} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days === 1 ? '' : 's'} ago`;
  return formatDate(iso);
}

export function formatPercent(ratio, decimals = 1) {
  const num = Number(ratio);
  if (Number.isNaN(num)) return '0%';
  return `${(num * 100).toFixed(decimals)}%`;
}

export function formatStage(stage) {
  const map = {
    Lead: 'neutral',
    Qualified: 'info',
    Proposal: 'info',
    Negotiation: 'warning',
    Won: 'success',
    Lost: 'danger'
  };
  return map[stage] || 'default';
}

export function getInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map(part => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';
}

export function truncate(s, max = 48) {
  const t = String(s || '');
  return t.length <= max ? t : t.slice(0, max - 1) + '…';
}
