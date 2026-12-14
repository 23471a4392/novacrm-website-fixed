/** NovaCRM Bulk CSV Import & Formula-Safe Export REST Routes */
import { assertAllowed } from '../../assets/core/rbac.js';
import { previewCsvImport, exportEntitiesCsv } from '../../assets/services/importExportService.js';
import { appendAuditLog } from '../../assets/services/auditService.js';

const IMPORTABLE = new Set(['contacts', 'deals', 'tasks']);
const EXPORTABLE = new Set(['contacts', 'deals', 'tasks', 'accounts', 'products', 'campaigns', 'quotes', 'tickets']);

export function registerImportExportRoutes(router) {
  router.post('/api/import/preview', ({ db, role = 'Admin', body }) => {
    const entity = String(body.entity || '').trim();
    if (!IMPORTABLE.has(entity)) {
      return { status: 400, data: { error: `Unsupported import entity: ${entity}` } };
    }
    assertAllowed(role, entity, 'import');
    const existing = db.list(entity);
    const preview = previewCsvImport(entity, body.csv || '', existing);
    return { status: 200, data: preview };
  });

  router.post('/api/import/commit', ({ db, role = 'Admin', actor, body }) => {
    const entity = String(body.entity || '').trim();
    if (!IMPORTABLE.has(entity)) {
      return { status: 400, data: { error: `Unsupported import entity: ${entity}` } };
    }
    assertAllowed(role, entity, 'import');
    const state = db.readAll();
    const preview = previewCsvImport(entity, body.csv || '', state[entity] || []);
    if (preview.valid.length) {
      state[entity] = [...preview.valid, ...(state[entity] || [])];
      state.auditLog = appendAuditLog(state.auditLog, {
        actor: actor || 'API',
        role,
        action: 'import',
        entityType: entity,
        entityId: '',
        summary: `Imported ${preview.valid.length} ${entity} via CSV`
      });
      db.writeAll(state);
    }
    return {
      status: 200,
      data: {
        imported: preview.valid.length,
        skippedInvalid: preview.invalid.length,
        skippedDuplicates: preview.duplicates.length
      }
    };
  });

  router.get('/api/export/:entity', ({ db, role = 'Admin', params, res }) => {
    const entity = String(params.entity || '').trim();
    if (!EXPORTABLE.has(entity)) {
      return { status: 400, data: { error: `Unsupported export entity: ${entity}` } };
    }
    assertAllowed(role, entity, 'export');
    const csv = exportEntitiesCsv(entity, db.list(entity));
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="novacrm-${entity}.csv"`);
    res.end(csv);
    return undefined;
  });
}
