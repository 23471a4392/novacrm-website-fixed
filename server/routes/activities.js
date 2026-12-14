/** NovaCRM Activity Timeline REST Routes */
import { assertAllowed } from '../../assets/core/rbac.js';
import { sanitizeRecord } from '../../assets/utils/security.js';
import { required } from '../../assets/utils/validators.js';

export function registerActivityRoutes(router) {
  router.get('/api/activities', ({ db, role = 'Admin', query }) => {
    assertAllowed(role, 'activities', 'read');
    let items = db.readAll().activities || [];
    if (query.type) {
      const targetType = String(query.type).toLowerCase();
      items = items.filter(a => String(a.type || '').toLowerCase() === targetType);
    }
    return { status: 200, data: { items, total: items.length } };
  });

  router.post('/api/activities', ({ db, role = 'Admin', body }) => {
    assertAllowed(role, 'activities', 'create');
    const clean = sanitizeRecord(body);
    if (!required(clean.text)) {
      return { status: 422, data: { error: 'Activity text is required' } };
    }
    const state = db.readAll();
    const entry = {
      id: `ACT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      type: clean.type || 'Note',
      text: String(clean.text).trim(),
      time: clean.time || 'Just now',
      createdAt: new Date().toISOString()
    };
    db.writeAll({ ...state, activities: [entry, ...(state.activities || [])] });
    return { status: 201, data: entry };
  });
}
