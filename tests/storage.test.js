import { describe, it, expect, beforeEach } from '@jest/globals';
import {
  SCHEMA_VERSION,
  load,
  save,
  remove,
  exportAll,
  migrateWorkspace,
  computeChecksum,
  exportWorkspace,
  importWorkspace,
  createMemoryStorage
} from '../assets/utils/storage.js';

describe('NovaCRM Versioned Storage', () => {
  beforeEach(() => {
    globalThis.localStorage = createMemoryStorage();
  });

  it('saves, loads, removes, and exports keys safely', () => {
    expect(save('prefs', { theme: 'dark' })).toBe(true);
    expect(load('prefs', null)).toEqual({ theme: 'dark' });
    expect(exportAll(['prefs', 'missing'])).toEqual({ prefs: { theme: 'dark' }, missing: null });
    remove('prefs');
    expect(load('prefs', 'fallback')).toBe('fallback');
  });

  it('migrates v1 CRM payload to current schema version', () => {
    const v1 = {
      contacts: [{ id: 1, name: 'Aarav' }],
      deals: [],
      tasks: [],
      activities: [],
      settings: { company: 'Acme', currency: 'INR', theme: 'light' }
    };
    const migrated = migrateWorkspace(v1);
    expect(migrated.schemaVersion).toBe(SCHEMA_VERSION);
    expect(migrated.contacts).toHaveLength(1);
    expect(Array.isArray(migrated.accounts)).toBe(true);
    expect(Array.isArray(migrated.products)).toBe(true);
    expect(Array.isArray(migrated.quotes)).toBe(true);
    expect(Array.isArray(migrated.tickets)).toBe(true);
    expect(Array.isArray(migrated.auditLog)).toBe(true);
  });

  it('exports workspace with deterministic checksum and validates on import', () => {
    const data = migrateWorkspace({ contacts: [{ id: 1, name: 'Diya' }] });
    const pkg = exportWorkspace(data);
    expect(pkg.checksum).toBe(computeChecksum(pkg.data));
    expect(importWorkspace(pkg).contacts[0].name).toBe('Diya');

    const tampered = { ...pkg, data: { ...pkg.data, contacts: [] } };
    expect(() => importWorkspace(tampered)).toThrow(/checksum/i);
  });
});
