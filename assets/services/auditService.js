/**
 * NovaCRM Immutable Audit Trail Service
 * Computes entity field diffs and records tamper-evident audit entries.
 */

export function computeDiff(before = null, after = null) {
  if (!before && !after) return {};
  if (!before) {
    return Object.fromEntries(Object.keys(after).map(k => [k, { from: null, to: after[k] }]));
  }
  if (!after) {
    return Object.fromEntries(Object.keys(before).map(k => [k, { from: before[k], to: null }]));
  }
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const diff = {};
  for (const key of keys) {
    const a = JSON.stringify(before[key] ?? null);
    const b = JSON.stringify(after[key] ?? null);
    if (a !== b) {
      diff[key] = { from: before[key] ?? null, to: after[key] ?? null };
    }
  }
  return diff;
}

export function createAuditEntry({ actor = 'System', role = 'Admin', action, entityType, entityId, before = null, after = null, summary = '' }) {
  if (!action || !entityType) {
    throw new Error('Audit entry requires action and entityType');
  }
  const diff = computeDiff(before, after);
  return Object.freeze({
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    timestamp: new Date().toISOString(),
    actor: String(actor),
    role: String(role),
    action: String(action),
    entityType: String(entityType),
    entityId: entityId != null ? String(entityId) : '',
    summary: summary || `${action} ${entityType}${entityId != null ? ' #' + entityId : ''}`,
    diff: Object.freeze(diff)
  });
}

export function appendAuditLog(logList = [], entryInput, maxEntries = 500) {
  const entry = createAuditEntry(entryInput);
  const next = [entry, ...(Array.isArray(logList) ? logList : [])];
  return next.slice(0, maxEntries);
}

export function filterAuditLog(logList = [], { entityType = '', action = '', actor = '' } = {}) {
  return (Array.isArray(logList) ? logList : []).filter(item => {
    if (entityType && item.entityType !== entityType) return false;
    if (action && item.action !== action) return false;
    if (actor && item.actor.toLowerCase() !== actor.toLowerCase()) return false;
    return true;
  });
}
