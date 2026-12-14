/** NovaCRM Deals Domain Module */
import { getStageProbability } from '../core/config.js';
import { isDueWithin } from '../utils/dates.js';

export const moduleKey = 'deals';
export const moduleTitle = 'Deals';

export function byStage(list, stage) {
  if (!stage || stage === 'All') return list;
  return (Array.isArray(list) ? list : []).filter(d => d.stage === stage);
}

export function pipelineValue(list) {
  return (Array.isArray(list) ? list : []).reduce((sum, d) => sum + (Number(d.value) || 0), 0);
}

export function stageCounts(list) {
  const counts = {};
  (Array.isArray(list) ? list : []).forEach(d => {
    counts[d.stage] = (counts[d.stage] || 0) + 1;
  });
  return counts;
}

export function weightedPipelineValue(list) {
  return (Array.isArray(list) ? list : []).reduce((sum, d) => {
    const prob = d.probability != null ? Number(d.probability) : getStageProbability(d.stage);
    return sum + ((Number(d.value) || 0) * Math.max(0, Math.min(100, prob))) / 100;
  }, 0);
}

export function computeWinRate(list) {
  const deals = Array.isArray(list) ? list : [];
  const won = deals.filter(d => d.stage === 'Won').length;
  const lost = deals.filter(d => d.stage === 'Lost').length;
  const closed = won + lost;
  return closed ? won / closed : 0;
}

export function moveDealStage(list, id, nextStage, meta = {}) {
  const probability = meta.probability != null ? Number(meta.probability) : getStageProbability(nextStage);
  return (Array.isArray(list) ? list : []).map(d => {
    if (d.id !== id) return d;
    const updated = { ...d, stage: nextStage, probability };
    if (nextStage === 'Lost' && meta.lossReason) updated.lossReason = meta.lossReason;
    return updated;
  });
}

export function dealsClosingSoon(list, days = 14, referenceDate = new Date()) {
  return (Array.isArray(list) ? list : [])
    .filter(d => d.stage !== 'Won' && d.stage !== 'Lost' && isDueWithin(d.close ?? d.closeDate, days, referenceDate))
    .sort((a, b) => String(a.close ?? a.closeDate).localeCompare(String(b.close ?? b.closeDate)));
}
