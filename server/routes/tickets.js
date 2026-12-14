/** NovaCRM Support Tickets REST API Routes */
import { assertAllowed } from '../../assets/core/rbac.js';
import { filterTickets, computeSlaDueDate, isSlaBreached } from '../../assets/modules/tickets.js';
import { validateTicket } from '../../assets/utils/validators.js';
import { sanitizeText } from '../../assets/utils/security.js';
import { registerCrudRoutes } from './crudFactory.js';

export function registerTicketRoutes(router) {
  registerCrudRoutes(router, {
    resource: 'tickets',
    basePath: '/api/tickets',
    validate: validateTicket,
    filterFn: (items, query) => filterTickets(items, query),
    enrichFn: tk => ({
      ...tk,
      slaDue: tk.slaDue || computeSlaDueDate(tk.severity),
      slaBreached: isSlaBreached(tk)
    })
  });

  router.patch('/api/tickets/:id/resolve', ({ db, role = 'Admin', params, body }) => {
    assertAllowed(role, 'tickets', 'update');
    const existing = db.getById('tickets', params.id);
    if (!existing) return { status: 404, data: { error: 'Ticket not found' } };
    const updated = db.update('tickets', params.id, {
      status: 'Resolved',
      resolutionNote: sanitizeText(body.resolutionNote || 'Resolved via API', 300)
    });
    return { status: 200, data: updated };
  });
}
