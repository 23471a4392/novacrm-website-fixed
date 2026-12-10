import { describe, it, expect } from '@jest/globals';
import { computeDiff, createAuditEntry, appendAuditLog, filterAuditLog } from '../assets/services/auditService.js';

describe('NovaCRM Audit Trail Service', () => {
  it('computes accurate field-level diffs across create, update, and delete', () => {
    expect(computeDiff(null, { name: 'Acme' })).toEqual({ name: { from: null, to: 'Acme' } });
    expect(computeDiff({ name: 'Acme', stage: 'Lead' }, { name: 'Acme', stage: 'Proposal' })).toEqual({
      stage: { from: 'Lead', to: 'Proposal' }
    });
    expect(computeDiff({ name: 'Acme' }, null)).toEqual({ name: { from: 'Acme', to: null } });
  });

  it('creates frozen audit entries, appends bounded logs, and filters entries', () => {
    const entry = createAuditEntry({
      actor: 'Priya',
      role: 'Manager',
      action: 'update',
      entityType: 'deal',
      entityId: 11,
      before: { stage: 'Lead' },
      after: { stage: 'Won' }
    });
    expect(Object.isFrozen(entry)).toBe(true);
    expect(entry.diff.stage).toEqual({ from: 'Lead', to: 'Won' });

    let log = [];
    log = appendAuditLog(log, { actor: 'Priya', action: 'create', entityType: 'contact', entityId: 1 }, 2);
    log = appendAuditLog(log, { actor: 'Rahul', action: 'update', entityType: 'deal', entityId: 11 }, 2);
    log = appendAuditLog(log, { actor: 'Arjun', action: 'delete', entityType: 'task', entityId: 21 }, 2);

    expect(log).toHaveLength(2);
    expect(filterAuditLog(log, { entityType: 'deal', actor: 'rahul' })).toHaveLength(1);
    expect(() => createAuditEntry({ action: '', entityType: 'deal' })).toThrow();
  });
});
