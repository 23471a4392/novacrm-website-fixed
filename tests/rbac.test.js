import { describe, it, expect } from '@jest/globals';
import { ROLES, can, assertAllowed, getRoleCapabilities } from '../assets/core/rbac.js';

describe('NovaCRM RBAC Matrix', () => {
  it('enforces role capabilities across CRM resources', () => {
    expect(ROLES).toEqual(['Admin', 'Manager', 'Rep', 'Viewer']);
    expect(can('Admin', 'settings', 'admin')).toBe(true);
    expect(can('Manager', 'deals', 'delete')).toBe(true);
    expect(can('Manager', 'settings', 'admin')).toBe(false);
    expect(can('Rep', 'contacts', 'create')).toBe(true);
    expect(can('Rep', 'contacts', 'delete')).toBe(false);
    expect(can('Viewer', 'deals', 'read')).toBe(true);
    expect(can('Viewer', 'deals', 'create')).toBe(false);
    expect(can('Unknown', 'contacts', 'read')).toBe(false);
  });

  it('throws 403 error on assertAllowed failure and exposes capability map', () => {
    expect(assertAllowed('Rep', 'quotes', 'create')).toBe(true);
    expect(() => assertAllowed('Viewer', 'contacts', 'delete')).toThrow(/Forbidden/);
    try {
      assertAllowed('Viewer', 'contacts', 'delete');
    } catch (err) {
      expect(err.statusCode).toBe(403);
    }
    expect(getRoleCapabilities('Rep').deals).toContain('update');
  });
});
