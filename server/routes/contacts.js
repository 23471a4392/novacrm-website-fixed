/** NovaCRM Contacts REST API Routes */
import { filterContacts, computeLeadScore } from '../../assets/modules/contacts.js';
import { validateContact } from '../../assets/utils/validators.js';
import { registerCrudRoutes } from './crudFactory.js';

export function registerContactRoutes(router) {
  registerCrudRoutes(router, {
    resource: 'contacts',
    basePath: '/api/contacts',
    validate: validateContact,
    filterFn: (items, query) => filterContacts(items, query),
    enrichFn: c => ({ ...c, leadScore: computeLeadScore(c) })
  });
}
