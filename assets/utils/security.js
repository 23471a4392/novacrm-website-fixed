/**
 * NovaCRM Security & Sanitization Utilities
 * Provides HTML XSS encoding, URL protocol validation, CSV formula-injection protection,
 * control-character stripping, and prototype-pollution-safe object sanitization.
 */

const HTML_ENTITIES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;',
  '`': '&#x60;'
};

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_URL_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"'/`]/g, ch => HTML_ENTITIES[ch]);
}

export function stripHtml(value) {
  return String(value ?? '').replace(/<[^>]*>/g, '').trim();
}

export function sanitizeText(value, maxLength = 500) {
  const cleaned = Array.from(String(value ?? ''))
    .filter(ch => {
      const code = ch.charCodeAt(0);
      return code === 9 || code === 10 || (code >= 32 && code !== 127);
    })
    .join('')
    .trim();
  if (Number.isInteger(maxLength) && maxLength > 0 && cleaned.length > maxLength) {
    return cleaned.slice(0, maxLength);
  }
  return cleaned;
}

export function sanitizeUrl(url, allowedProtocols = ALLOWED_URL_PROTOCOLS) {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  if (raw.startsWith('#') || (raw.startsWith('/') && !raw.startsWith('//'))) {
    return raw;
  }
  try {
    const parsed = new URL(raw);
    if (!allowedProtocols.has(parsed.protocol.toLowerCase())) {
      return '';
    }
    return parsed.href;
  } catch {
    return '';
  }
}

export function sanitizeCsvCell(value) {
  const str = String(value ?? '');
  if (!str) return '';
  if (/^[=+\-@\t\r]/.test(str)) {
    return "'" + str;
  }
  return str;
}

export function sanitizeRecord(input, maxFieldLength = 500) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }
  const out = {};
  for (const [key, val] of Object.entries(input)) {
    if (DANGEROUS_KEYS.has(key)) continue;
    if (typeof val === 'string') {
      out[key] = sanitizeText(val, maxFieldLength);
    } else if (Array.isArray(val)) {
      out[key] = val.map(item => (typeof item === 'string' ? sanitizeText(item, maxFieldLength) : item));
    } else {
      out[key] = val;
    }
  }
  return out;
}
