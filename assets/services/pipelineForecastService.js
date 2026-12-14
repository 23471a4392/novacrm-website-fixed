/** NovaCRM Revenue Quota Attainment, Conversion Funnel, Loss Analytics, & Sales Velocity Service */
import { computeWinRate, pipelineValue, weightedPipelineValue } from '../modules/deals.js';

const FUNNEL_ORDER = ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Won'];

/** Compute closed-won and projected quota attainment per owner against target map. */
export function computeQuotaAttainment(deals = [], ownerTargets = {}) {
  const safe = Array.isArray(deals) ? deals : [];
  const owners = new Set([
    ...Object.keys(ownerTargets || {}),
    ...safe.map(d => d.owner).filter(Boolean)
  ]);

  return [...owners]
    .sort()
    .map(owner => {
      const repDeals = safe.filter(d => d.owner === owner);
      const target = Math.max(0, Number(ownerTargets[owner] ?? 250000));
      const closedWon = pipelineValue(repDeals.filter(d => d.stage === 'Won'));
      const openWeighted = weightedPipelineValue(repDeals.filter(d => d.stage !== 'Won' && d.stage !== 'Lost'));
      const projected = Number((closedWon + openWeighted).toFixed(2));
      const closedAttainmentPct = target > 0 ? Number(((closedWon / target) * 100).toFixed(1)) : 0;
      const projectedAttainmentPct = target > 0 ? Number(((projected / target) * 100).toFixed(1)) : 0;
      return { owner, target, closedWon, openWeighted: Number(openWeighted.toFixed(2)), projected, closedAttainmentPct, projectedAttainmentPct };
    });
}

/** Calculate cumulative progression ratios across standard pipeline stages. */
export function computeStageConversions(deals = []) {
  const safe = Array.isArray(deals) ? deals : [];
  const active = safe.filter(d => d.stage !== 'Lost');
  const stageIdx = new Map(FUNNEL_ORDER.map((s, i) => [s, i]));

  return FUNNEL_ORDER.map((stage, idx) => {
    const reached = active.filter(d => (stageIdx.get(d.stage) ?? -1) >= idx).length;
    const rate = active.length ? Number(((reached / active.length) * 100).toFixed(1)) : 0;
    return { stage, reachedCount: reached, cumulativePercent: rate };
  });
}

/** Summarize Lost deals grouped cleanly by lossReason for win/loss post-mortems. */
export function summarizeLossReasons(deals = []) {
  const groups = new Map();
  for (const d of Array.isArray(deals) ? deals : []) {
    if (d.stage !== 'Lost') continue;
    const reason = String(d.lossReason || d.lostReason || 'Unspecified').trim() || 'Unspecified';
    if (!groups.has(reason)) groups.set(reason, { reason, count: 0, lostValue: 0 });
    const row = groups.get(reason);
    row.count++;
    row.lostValue += Number(d.value) || 0;
  }
  return [...groups.values()].sort((a, b) => b.lostValue - a.lostValue || b.count - a.count);
}

/** Compute sales velocity ($ per day) from active pipeline size, avg deal value, win rate, and cycle length. */
export function computeSalesVelocity(deals = [], avgCycleDays = 30) {
  const safe = Array.isArray(deals) ? deals : [];
  const openDeals = safe.filter(d => d.stage !== 'Won' && d.stage !== 'Lost');
  const cycle = Math.max(1, Number(avgCycleDays) || 30);
  const winRate = computeWinRate(safe);
  const avgDealValue = openDeals.length ? pipelineValue(openDeals) / openDeals.length : 0;
  const dailyVelocity = (openDeals.length * avgDealValue * winRate) / cycle;
  return {
    openCount: openDeals.length,
    avgDealValue: Number(avgDealValue.toFixed(2)),
    winRate: Number(winRate.toFixed(4)),
    cycleDays: cycle,
    dailyVelocity: Number(dailyVelocity.toFixed(2)),
    monthlyRunRate: Number((dailyVelocity * 30).toFixed(2))
  };
}
