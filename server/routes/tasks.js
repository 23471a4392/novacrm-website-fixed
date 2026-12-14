/** NovaCRM Tasks REST API Routes */
import { assertAllowed } from '../../assets/core/rbac.js';
import { byPriority, openTasks } from '../../assets/modules/tasks.js';
import { validateTask } from '../../assets/utils/validators.js';
import { registerCrudRoutes } from './crudFactory.js';

export function registerTaskRoutes(router) {
  registerCrudRoutes(router, {
    resource: 'tasks',
    basePath: '/api/tasks',
    validate: validateTask,
    filterFn: (items, query) => {
      let out = byPriority(items, query.priority);
      if (query.openOnly === 'true') out = openTasks(out);
      if (query.status && query.status !== 'All') out = out.filter(t => t.status === query.status);
      if (query.search) {
        const s = query.search.toLowerCase();
        out = out.filter(t => JSON.stringify(t).toLowerCase().includes(s));
      }
      return out;
    }
  });

  router.patch('/api/tasks/:id/toggle', ({ db, role = 'Admin', params }) => {
    assertAllowed(role, 'tasks', 'update');
    const existing = db.getById('tasks', params.id);
    if (!existing) return { status: 404, data: { error: 'Task not found' } };
    const nextStatus = existing.status === 'Done' ? 'Open' : 'Done';
    const updated = db.update('tasks', params.id, { status: nextStatus });
    return { status: 200, data: updated };
  });
}
