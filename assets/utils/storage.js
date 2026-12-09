/** NovaCRM LocalStorage persistence with schema versioning, migrations, and integrity checksums. */
const PREFIX = 'novacrm_';
export const SCHEMA_VERSION = 2;

export function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
    removeItem: k => { store.delete(k); },
    clear: () => { store.clear(); }
  };
}

function getStorage() {
  if (typeof globalThis.localStorage !== 'undefined' && globalThis.localStorage) {
    return globalThis.localStorage;
  }
  return null;
}

export function load(key, fallback) {
  try {
    const store = getStorage();
    if (!store) return fallback;
    const raw = store.getItem(PREFIX + key);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    const store = getStorage();
    if (!store) return false;
    store.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key) {
  const store = getStorage();
  if (store) store.removeItem(PREFIX + key);
}

export function exportAll(keys) {
  const out = {};
  keys.forEach(k => { out[k] = load(k, null); });
  return out;
}

export function migrateWorkspace(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    schemaVersion: SCHEMA_VERSION,
    contacts: Array.isArray(src.contacts) ? src.contacts : [],
    deals: Array.isArray(src.deals) ? src.deals : [],
    tasks: Array.isArray(src.tasks) ? src.tasks : [],
    accounts: Array.isArray(src.accounts) ? src.accounts : [],
    products: Array.isArray(src.products) ? src.products : [],
    campaigns: Array.isArray(src.campaigns) ? src.campaigns : [],
    quotes: Array.isArray(src.quotes) ? src.quotes : [],
    tickets: Array.isArray(src.tickets) ? src.tickets : [],
    notes: Array.isArray(src.notes) ? src.notes : [],
    activities: Array.isArray(src.activities) ? src.activities : [],
    auditLog: Array.isArray(src.auditLog) ? src.auditLog : [],
    settings: {
      company: src.settings?.company || 'NovaCRM',
      currency: src.settings?.currency || 'INR',
      theme: src.settings?.theme || 'light',
      role: src.settings?.role || 'Admin',
      locale: src.settings?.locale || 'en-IN'
    }
  };
}

export function computeChecksum(payload) {
  const str = JSON.stringify(payload || {});
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function exportWorkspace(data) {
  const migrated = migrateWorkspace(data);
  return {
    app: 'NovaCRM',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    checksum: computeChecksum(migrated),
    data: migrated
  };
}

export function importWorkspace(pkg) {
  if (!pkg || typeof pkg !== 'object') {
    throw new Error('Invalid workspace export payload');
  }
  if (pkg.checksum && pkg.data) {
    const expected = computeChecksum(pkg.data);
    if (pkg.checksum !== expected) {
      throw new Error('Workspace backup checksum mismatch');
    }
    return migrateWorkspace(pkg.data);
  }
  return migrateWorkspace(pkg);
}
