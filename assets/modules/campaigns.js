/** NovaCRM Marketing Campaigns Domain Module */

export const moduleKey = 'campaigns';
export const moduleTitle = 'Campaigns';

export function filterCampaigns(list, { channel = '', status = '', search = '' } = {}) {
  const q = String(search || '').trim().toLowerCase();
  return (Array.isArray(list) ? list : []).filter(c => {
    if (channel && channel !== 'All' && c.channel !== channel) return false;
    if (status && status !== 'All' && c.status !== status) return false;
    if (q) {
      const hay = `${c.name || ''} ${c.channel || ''} ${c.status || ''} ${c.goal || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function costPerLead(campaign = {}) {
  const leads = Number(campaign.leads) || 0;
  const budget = Number(campaign.budget) || 0;
  if (leads <= 0) return null;
  return Number((budget / leads).toFixed(2));
}

export function estimateCampaignRoi(campaign = {}, avgRevenuePerLead = 1500) {
  const budget = Number(campaign.budget) || 0;
  const leads = Number(campaign.leads) || 0;
  const estRevenue = leads * avgRevenuePerLead;
  if (budget <= 0) return 0;
  return Number((((estRevenue - budget) / budget) * 100).toFixed(1));
}

export function summarizeCampaigns(list) {
  const items = Array.isArray(list) ? list : [];
  const byChannel = {};
  let totalBudget = 0;
  let totalLeads = 0;
  let activeCount = 0;
  for (const c of items) {
    totalBudget += Number(c.budget) || 0;
    totalLeads += Number(c.leads) || 0;
    if (c.status === 'Active') activeCount++;
    const ch = c.channel || 'Other';
    byChannel[ch] = (byChannel[ch] || 0) + (Number(c.leads) || 0);
  }
  return {
    total: items.length,
    activeCount,
    totalBudget,
    totalLeads,
    avgCpl: totalLeads ? Number((totalBudget / totalLeads).toFixed(2)) : 0,
    byChannel
  };
}
