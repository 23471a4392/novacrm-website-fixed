import { describe, it, expect, afterEach } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createJsonDb } from '../server/db.js';

describe('NovaCRM Server JSON Database', () => {
  const tempDirs = [];

  afterEach(() => {
    while (tempDirs.length) {
      fs.rmSync(tempDirs.pop(), { recursive: true, force: true });
    }
  });

  it('initializes seed data and performs atomic CRUD operations', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-db-'));
    tempDirs.push(dir);
    const db = createJsonDb(path.join(dir, 'crm.json'));

    expect(db.list('contacts')).toHaveLength(4);
    const created = db.insert('contacts', { id: 99, name: 'Test User', email: 'test@example.com' });
    expect(db.getById('contacts', 99).name).toBe('Test User');
    expect(created.id).toBe(99);

    const updated = db.update('contacts', 99, { status: 'Active' });
    expect(updated.status).toBe('Active');
    expect(db.update('contacts', 9999, { status: 'Active' })).toBeNull();

    expect(db.remove('contacts', 99)).toBe(true);
    expect(db.remove('contacts', 99)).toBe(false);

    db.reset();
    expect(db.list('contacts')).toHaveLength(4);
  });
});
