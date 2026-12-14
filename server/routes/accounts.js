/** NovaCRM Accounts REST API Routes */
import { filterAccounts, classifyAccountTier } from '../../assets/modules/accounts.js';
import { validateAccount } from '../../assets/utils/validators.js';
import { registerCrudRoutes } from './crudFactory.js';

export function registerAccountRoutes(router) {
  registerCrudRoutes(router, {
    resource: 'accounts',
    basePath: '/api/accounts',
    validate: validateAccount,
    filterFn: (items, query) => filterAccounts(items, query),
    enrichFn: acc => ({ ...acc, tier: classifyAccountTier(acc) })
  });
}
