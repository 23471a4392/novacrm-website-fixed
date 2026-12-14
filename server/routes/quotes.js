/** NovaCRM Quotes (CPQ) REST API Routes */
import { assertAllowed } from '../../assets/core/rbac.js';
import { calculateQuoteTotals, QUOTE_STATUSES } from '../../assets/modules/quotes.js';
import { validateQuote } from '../../assets/utils/validators.js';
import { registerCrudRoutes } from './crudFactory.js';

export function registerQuoteRoutes(router) {
  registerCrudRoutes(router, {
    resource: 'quotes',
    basePath: '/api/quotes',
    validate: validateQuote,
    enrichFn: q => ({
      ...q,
      ...calculateQuoteTotals(q.items, q.discountPercent, q.taxPercent ?? 18)
    })
  });

  router.patch('/api/quotes/:id/status', ({ db, role = 'Admin', params, body }) => {
    assertAllowed(role, 'quotes', 'update');
    const existing = db.getById('quotes', params.id);
    if (!existing) return { status: 404, data: { error: 'Quote not found' } };
    if (!QUOTE_STATUSES.includes(body.status)) {
      return { status: 422, data: { error: 'Invalid quote status' } };
    }
    return { status: 200, data: db.update('quotes', params.id, { status: body.status }) };
  });
}
