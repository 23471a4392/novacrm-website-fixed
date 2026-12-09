/**
 * NovaCRM Hash-Based SPA Router
 * Parses hash URLs (e.g. #contacts/42?status=Active), resolves routes, and notifies listeners.
 */

export const DEFAULT_ROUTES = [
  'dashboard',
  'contacts',
  'deals',
  'tasks',
  'accounts',
  'products',
  'quotes',
  'campaigns',
  'tickets',
  'activities',
  'reports',
  'settings'
];

export function parseHash(hashValue, validRoutes = DEFAULT_ROUTES, fallback = 'dashboard') {
  const raw = String(hashValue || '').replace(/^#\/?/, '').trim();
  if (!raw) {
    return { page: fallback, id: null, query: {}, raw: `#${fallback}` };
  }
  const [pathPart, queryPart = ''] = raw.split('?');
  const segments = pathPart.split('/').filter(Boolean);
  const candidate = (segments[0] || fallback).toLowerCase();
  const page = validRoutes.includes(candidate) ? candidate : fallback;
  const id = page === candidate && segments[1] ? decodeURIComponent(segments[1]) : null;
  const query = {};
  if (queryPart) {
    const params = new URLSearchParams(queryPart);
    for (const [k, v] of params.entries()) {
      query[k] = v;
    }
  }
  return { page, id, query, raw: `#${page}${id ? '/' + encodeURIComponent(id) : ''}${queryPart ? '?' + queryPart : ''}` };
}

export function buildHash(page, id = null, query = {}) {
  const base = `#${page}${id != null && id !== '' ? '/' + encodeURIComponent(String(id)) : ''}`;
  const entries = Object.entries(query || {}).filter(([, v]) => v != null && v !== '');
  if (!entries.length) return base;
  const qs = new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
  return `${base}?${qs}`;
}

export function createRouter(options = {}) {
  const validRoutes = options.routes || DEFAULT_ROUTES;
  const fallback = options.fallback || 'dashboard';
  const listeners = new Set();
  let current = parseHash(options.initialHash || `#${fallback}`, validRoutes, fallback);

  function navigate(page, id = null, query = {}) {
    const targetPage = validRoutes.includes(page) ? page : fallback;
    const nextHash = buildHash(targetPage, id, query);
    current = parseHash(nextHash, validRoutes, fallback);
    if (typeof window !== 'undefined' && window.location && window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    for (const fn of [...listeners]) fn(current);
    return current;
  }

  function syncFromHash(hashValue) {
    current = parseHash(hashValue, validRoutes, fallback);
    for (const fn of [...listeners]) fn(current);
    return current;
  }

  function onChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getCurrent() {
    return { ...current, query: { ...current.query } };
  }

  return { navigate, syncFromHash, onChange, getCurrent, parseHash, buildHash };
}
