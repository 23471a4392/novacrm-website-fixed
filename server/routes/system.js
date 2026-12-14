/** NovaCRM System, Analytics, Search, Audit, & Auth REST Routes */
import { assertAllowed, ROLES } from '../../assets/core/rbac.js';
import { computeExecutiveKpis, computeStageFunnel, computeOwnerLeaderboard, forecastByQuarter } from '../../assets/services/analyticsService.js';
import { globalSearch } from '../../assets/services/searchService.js';
import { filterAuditLog } from '../../assets/services/auditService.js';
import { exportWorkspace } from '../../assets/utils/storage.js';

export function registerSystemRoutes(router, { tokenManager } = {}) {
  router.get('/api/health', ({ db }) => {
    const state = db.readAll();
    return {
      status: 200,
      data: {
        ok: true,
        service: 'novacrm-api',
        schemaVersion: state.schemaVersion,
        counts: {
          contacts: state.contacts.length,
          deals: state.deals.length,
          tasks: state.tasks.length,
          accounts: state.accounts.length
        }
      }
    };
  });

  router.post('/api/auth/token', ({ body }) => {
    if (!tokenManager) return { status: 501, data: { error: 'Auth disabled' } };
    const name = String(body.name || 'Priya').trim();
    const role = ROLES.includes(body.role) ? body.role : 'Rep';
    const token = tokenManager.signToken({ sub: name.toLowerCase(), name, role });
    return { status: 200, data: { token, user: { name, role } } };
  });

  router.get('/api/analytics', ({ db, role = 'Admin' }) => {
    assertAllowed(role, 'reports', 'read');
    const state = db.readAll();
    return {
      status: 200,
      data: {
        kpis: computeExecutiveKpis(state),
        funnel: computeStageFunnel(state.deals),
        leaderboard: computeOwnerLeaderboard(state.deals),
        forecast: forecastByQuarter(state.deals)
      }
    };
  });

  router.get('/api/search', ({ db, query }) => {
    const state = db.readAll();
    const results = globalSearch(state, query.q || '', {
      limit: Number(query.limit) || 20,
      types: query.types ? query.types.split(',').filter(Boolean) : null
    });
    return { status: 200, data: { results, total: results.length } };
  });

  router.get('/api/audit', ({ db, role = 'Admin', query }) => {
    assertAllowed(role, 'audit', 'read');
    const state = db.readAll();
    const entries = filterAuditLog(state.auditLog, query);
    return { status: 200, data: { items: entries, total: entries.length } };
  });

  router.get('/api/workspace/export', ({ db, role = 'Admin' }) => {
    assertAllowed(role, 'reports', 'export');
    return { status: 200, data: exportWorkspace(db.readAll()) };
  });

  router.post('/api/workspace/reset', ({ db, role = 'Admin' }) => {
    assertAllowed(role, 'settings', 'admin');
    const state = db.reset();
    return { status: 200, data: { reset: true, contacts: state.contacts.length } };
  });
}
