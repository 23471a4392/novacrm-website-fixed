import {
  computeQuotaAttainment,
  computeStageConversions,
  summarizeLossReasons,
  computeSalesVelocity
} from '../assets/services/pipelineForecastService.js';

describe('pipelineForecastService', () => {
  const deals = [
    { id: '1', owner: 'Priya', stage: 'Won', value: 100000 },
    { id: '2', owner: 'Priya', stage: 'Negotiation', value: 100000, probability: 75 },
    { id: '3', owner: 'Rahul', stage: 'Proposal', value: 60000, probability: 50 },
    { id: '4', owner: 'Rahul', stage: 'Lost', value: 40000, lossReason: 'Budget Freeze' }
  ];

  test('computes per-rep quota attainment and stage conversion funnel', () => {
    const quota = computeQuotaAttainment(deals, { Priya: 200000, Rahul: 100000 });
    const priya = quota.find(q => q.owner === 'Priya');
    expect(priya.closedAttainmentPct).toBe(50);
    expect(priya.projected).toBe(175000);

    const funnel = computeStageConversions(deals);
    expect(funnel[0].cumulativePercent).toBe(100);
    expect(funnel.find(f => f.stage === 'Won').reachedCount).toBe(1);
  });

  test('aggregates loss reasons and computes sales velocity metrics', () => {
    const losses = summarizeLossReasons(deals);
    expect(losses).toEqual([{ reason: 'Budget Freeze', count: 1, lostValue: 40000 }]);

    const vel = computeSalesVelocity(deals, 30);
    expect(vel.openCount).toBe(2);
    expect(vel.winRate).toBe(0.5);
    expect(vel.dailyVelocity).toBe(2666.67);
  });
});
