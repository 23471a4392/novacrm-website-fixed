/**
 * NovaCRM Role-Based Access Control (RBAC) Permission Matrix
 */

export const ROLES = ['Admin', 'Manager', 'Rep', 'Viewer'];

const MATRIX = {
  Admin: {
    '*': ['read', 'create', 'update', 'delete', 'export', 'import', 'admin']
  },
  Manager: {
    contacts: ['read', 'create', 'update', 'delete', 'export', 'import'],
    deals: ['read', 'create', 'update', 'delete', 'export'],
    tasks: ['read', 'create', 'update', 'delete'],
    accounts: ['read', 'create', 'update', 'export'],
    products: ['read', 'create', 'update'],
    quotes: ['read', 'create', 'update', 'delete', 'export'],
    campaigns: ['read', 'create', 'update'],
    tickets: ['read', 'create', 'update', 'delete'],
    notes: ['read', 'create', 'update', 'delete'],
    activities: ['read', 'create'],
    reports: ['read', 'export'],
    audit: ['read'],
    settings: ['read']
  },
  Rep: {
    contacts: ['read', 'create', 'update', 'export'],
    deals: ['read', 'create', 'update'],
    tasks: ['read', 'create', 'update'],
    accounts: ['read'],
    products: ['read'],
    quotes: ['read', 'create', 'update'],
    campaigns: ['read'],
    tickets: ['read', 'create', 'update'],
    notes: ['read', 'create', 'update'],
    activities: ['read', 'create'],
    reports: ['read'],
    settings: ['read']
  },
  Viewer: {
    contacts: ['read'],
    deals: ['read'],
    tasks: ['read'],
    accounts: ['read'],
    products: ['read'],
    quotes: ['read'],
    campaigns: ['read'],
    tickets: ['read'],
    notes: ['read'],
    activities: ['read'],
    reports: ['read'],
    settings: ['read']
  }
};

export function can(role, resource, action = 'read') {
  const perms = MATRIX[role];
  if (!perms) return false;
  if (Array.isArray(perms['*']) && perms['*'].includes(action)) return true;
  const resourcePerms = perms[resource];
  return Array.isArray(resourcePerms) && resourcePerms.includes(action);
}

export function assertAllowed(role, resource, action = 'read') {
  if (!can(role, resource, action)) {
    const err = new Error(`Forbidden: role '${role}' cannot '${action}' on '${resource}'`);
    err.statusCode = 403;
    throw err;
  }
  return true;
}

export function getRoleCapabilities(role) {
  return MATRIX[role] ? { ...MATRIX[role] } : {};
}
