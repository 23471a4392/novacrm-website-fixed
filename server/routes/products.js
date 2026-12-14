/** NovaCRM Products REST API Routes */
import { filterProducts } from '../../assets/modules/products.js';
import { validateProduct } from '../../assets/utils/validators.js';
import { registerCrudRoutes } from './crudFactory.js';

export function registerProductRoutes(router) {
  registerCrudRoutes(router, {
    resource: 'products',
    basePath: '/api/products',
    validate: validateProduct,
    filterFn: (items, query) => filterProducts(items, {
      ...query,
      activeOnly: query.activeOnly === 'true'
    })
  });
}
