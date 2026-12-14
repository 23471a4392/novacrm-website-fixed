import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  filterCampaigns,
  costPerLead,
  estimateCampaignRoi,
  summarizeCampaigns
} from '../assets/modules/campaigns.js';

const campaigns = [
  { id: 'CMP-1', name: 'Q3 Webinar', channel: 'Webinar', status: 'Active', budget: 4000, leads: 20, goal: 'Enterprise leads' },
  { id: 'CMP-2', name: 'Search Ads', channel: 'Ads', status: 'Completed', budget: 3000, leads: 10, goal: 'Inbound signups' },
  { id: 'CMP-3', name: 'Holiday Email', channel: 'Email', status: 'Draft', budget: 1000, leads: 0, goal: 'Retention' }
];

describe('NovaCRM Campaigns Module', () => {
  it('filters campaigns by channel, status, and search query', () => {
    expect(moduleKey).toBe('campaigns');
    expect(moduleTitle).toBe('Campaigns');
    expect(filterCampaigns(campaigns, { channel: 'Webinar', status: 'Active' })).toHaveLength(1);
    expect(filterCampaigns(campaigns, { search: 'retention' })).toHaveLength(1);
  });

  it('computes CPL, projected ROI, and channel lead summaries', () => {
    expect(costPerLead(campaigns[0])).toBe(200);
    expect(costPerLead(campaigns[2])).toBeNull();
    expect(estimateCampaignRoi(campaigns[0], 1000)).toBe(400);
    expect(summarizeCampaigns(campaigns)).toEqual({
      total: 3,
      activeCount: 1,
      totalBudget: 8000,
      totalLeads: 30,
      avgCpl: 266.67,
      byChannel: { Webinar: 20, Ads: 10, Email: 0 }
    });
  });
});
