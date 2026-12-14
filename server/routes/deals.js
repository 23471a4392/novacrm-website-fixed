/** NovaCRM Deals REST API Routes */
import { assertAllowed } from '../../assets/core/rbac.js';
import { getStageProbability } from '../../assets/core/config.js';
import { byStage } from '../../assets/modules/deals.js';
import { validateDeal, VALID_DEAL_STAGES } from '../../assets/utils/validators.js';
import { sanitizeText } from '../../assets/utils/security.js';
import { registerCrudRoutes } from './crudFactory.js';

export function registerDealRoutes(router) {
  registerCrudRoutes(router, {
    resource: 'deals',
    basePath: '/api/deals',
    validate: validateDeal,
    filterFn: (items, query) => {
      let out = byStage(items, query.stage);
      if (query.owner && query.owner !== 'All') {
        out = out.filter(d => d.owner === query.owner);
      }
      if (query.search) {
        const s = query.search.toLowerCase();
        out = out.filter(d => JSON.stringify(d).toLowerCase().includes(s));
      }
      return out;
    }
  });

  router.patch('/api/deals/:id/stage', ({ db, role = 'Admin', params, body }) => {
    assertAllowed(role, 'deals', 'update');
    const existing = db.getById('deals', params.id);
    if (!existing) return { status: 404, data: { error: 'Deal not found' } };
    const nextStage = sanitizeText(body.stage || '', 40);
    if (!VALID_DEAL_STAGES.includes(nextStage)) {
      return { status: 422, data: { error: 'Invalid deal stage' } };
    }
    const probability = body.probability != null ? Number(body.probability) : getStageProbability(nextStage);
    const patch = { stage: nextStage, probability };
    if (nextStage === 'Lost' && body.lossReason) {
      patch.lossReason = sanitizeText(body.lossReason, 200);
    }
    const updated = db.update('deals', params.id, patch);
    return { status: 200, data: updated };
  });
}
