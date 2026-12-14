/** NovaCRM Reusable REST CRUD Route Factory with RBAC, Sanitization, Validation & Audit Trail */
import { assertAllowed } from '../../assets/core/rbac.js';
import { sanitizeRecord } from '../../assets/utils/security.js';
import { hasErrors } from '../../assets/utils/validators.js';
import { appendAuditLog } from '../../assets/services/auditService.js';

export function registerCrudRoutes(router, {
  resource,
  basePath,
  validate,
  filterFn = null,
  enrichFn = null
}) {
  function recordAudit(db, { role, actor, action, entityId, before, after }) {
    const state = db.readAll();
    state.auditLog = appendAuditLog(state.auditLog, {
      actor: actor || 'API',
      role,
      action,
      entityType: resource,
      entityId,
      before,
      after
    });
    db.writeAll(state);
  }

  router.get(basePath, ({ db, role = 'Admin', query }) => {
    assertAllowed(role, resource, 'read');
    let items = db.list(resource);
    if (filterFn) items = filterFn(items, query);
    if (enrichFn) items = items.map(enrichFn);
    return { status: 200, data: { items, total: items.length } };
  });

  router.get(`${basePath}/:id`, ({ db, role = 'Admin', params }) => {
    assertAllowed(role, resource, 'read');
    const item = db.getById(resource, params.id);
    if (!item) return { status: 404, data: { error: `${resource} record not found` } };
    return { status: 200, data: enrichFn ? enrichFn(item) : item };
  });

  router.post(basePath, ({ db, role = 'Admin', actor, body }) => {
    assertAllowed(role, resource, 'create');
    const clean = sanitizeRecord(body);
    if (validate) {
      const errors = validate(clean);
      if (hasErrors(errors)) return { status: 422, data: { error: 'Validation failed', details: errors } };
    }
    const created = db.insert(resource, clean);
    recordAudit(db, { role, actor, action: 'create', entityId: created.id, before: null, after: created });
    return { status: 201, data: enrichFn ? enrichFn(created) : created };
  });

  router.put(`${basePath}/:id`, ({ db, role = 'Admin', actor, params, body }) => {
    assertAllowed(role, resource, 'update');
    const existing = db.getById(resource, params.id);
    if (!existing) return { status: 404, data: { error: `${resource} record not found` } };
    const clean = sanitizeRecord(body);
    const merged = { ...existing, ...clean, id: existing.id };
    if (validate) {
      const errors = validate(merged);
      if (hasErrors(errors)) return { status: 422, data: { error: 'Validation failed', details: errors } };
    }
    const updated = db.update(resource, params.id, clean);
    recordAudit(db, { role, actor, action: 'update', entityId: updated.id, before: existing, after: updated });
    return { status: 200, data: enrichFn ? enrichFn(updated) : updated };
  });

  router.delete(`${basePath}/:id`, ({ db, role = 'Admin', actor, params }) => {
    assertAllowed(role, resource, 'delete');
    const existing = db.getById(resource, params.id);
    if (!existing) return { status: 404, data: { error: `${resource} record not found` } };
    db.remove(resource, params.id);
    recordAudit(db, { role, actor, action: 'delete', entityId: existing.id, before: existing, after: null });
    return { status: 200, data: { deleted: true, id: existing.id } };
  });
}
