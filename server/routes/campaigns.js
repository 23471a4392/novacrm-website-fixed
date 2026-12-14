/** NovaCRM Campaigns REST API Routes */
import { filterCampaigns, costPerLead, estimateCampaignRoi } from '../../assets/modules/campaigns.js';
import { validateCampaign } from '../../assets/utils/validators.js';
import { registerCrudRoutes } from './crudFactory.js';

export function registerCampaignRoutes(router) {
  registerCrudRoutes(router, {
    resource: 'campaigns',
    basePath: '/api/campaigns',
    validate: validateCampaign,
    filterFn: (items, query) => filterCampaigns(items, query),
    enrichFn: c => ({
      ...c,
      cpl: costPerLead(c),
      estimatedRoiPercent: estimateCampaignRoi(c)
    })
  });
}
