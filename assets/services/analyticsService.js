/** NovaCRM Sales & Pipeline Analytics Service */
import { DEAL_STAGE_CONFIG } from '../core/config.js';
import { getQuarter } from '../utils/dates.js';
import { weightedPipelineValue, computeWinRate, pipelineValue } from '../modules/deals.js';

export function computeStageFunnel(deals = []) {
  const safe = Array.isArray(deals) ? deals : [];
  return DEAL_STAGE_CONFIG.map(stage => {
    const items = safe.filter(d => d.stage === stage.key);
    return {
      stage: stage.key,
      count: items.length,
      value: pipelineValue(items)
    };
  });
}

export function computeOwnerLeaderboard(deals = []) {
  const map = new Map();
  for (const d of Array.isArray(deals) ? deals : []) {
    const owner = d.owner || 'Unassigned';
    if (!map.has(owner)) {
      map.set(owner, { owner, totalDeals: 0, wonDeals: 0, wonRevenue: 0, openPipeline: 0 });
    }
    const row = map.get(owner);
    row.totalDeals++;
    const val = Number(d.value) || 0;
    if (d.stage === 'Won') {
      row.wonDeals++;
      row.wonRevenue += val;
    } else if (d.stage !== 'Lost') {
      row.openPipeline += val;
    }
  }
  return [...map.values()].sort((a, b) => b.wonRevenue - a.wonRevenue || b.openPipeline - a.openPipeline);
}

export function forecastByQuarter(deals = []) {
  const quarters = new Map();
  for (const d of Array.isArray(deals) ? deals : []) {
    if (d.stage === 'Lost') continue;
    const q = getQuarter(d.close ?? d.closeDate) || 'Unscheduled';
    if (!quarters.has(q)) quarters.set(q, { quarter: q, raw: 0, weighted: 0, count: 0 });
    const entry = quarters.get(q);
    entry.count++;
    entry.raw += Number(d.value) || 0;
    entry.weighted += weightedPipelineValue([d]);
  }
  return [...quarters.values()].sort((a, b) => a.quarter.localeCompare(b.quarter));
}

export function computeExecutiveKpis(db = {}) {
  const deals = Array.isArray(db.deals) ? db.deals : [];
  const contacts = Array.isArray(db.contacts) ? db.contacts : [];
  const wonRevenue = pipelineValue(deals.filter(d => d.stage === 'Won'));
  const openDeals = deals.filter(d => d.stage !== 'Won' && d.stage !== 'Lost');
  const openPipeline = pipelineValue(openDeals);
  const weightedForecast = weightedPipelineValue(openDeals);
  const winRate = computeWinRate(deals);

  return {
    totalContacts: contacts.length,
    openDealsCount: openDeals.length,
    openPipeline,
    weightedForecast,
    wonRevenue,
    winRate,
    avgDealSize: deals.length ? Math.round(pipelineValue(deals) / deals.length) : 0
  };
}
