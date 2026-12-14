import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  byStage,
  pipelineValue,
  stageCounts,
  weightedPipelineValue,
  computeWinRate,
  moveDealStage,
  dealsClosingSoon
} from '../assets/modules/deals.js';

const deals = [
  { id: 1, name: 'Acme', stage: 'Proposal', value: 100000, close: '2026-09-20', owner: 'Priya' },
  { id: 2, name: 'BlueSky', stage: 'Negotiation', value: 80000, probability: 75, close: '2026-09-12', owner: 'Rahul' },
  { id: 3, name: 'Vertex', stage: 'Won', value: 50000, close: '2026-09-01', owner: 'Priya' },
  { id: 4, name: 'GreenLeaf', stage: 'Lost', value: 40000, close: '2026-09-05', owner: 'Arjun', lossReason: 'Budget' }
];

describe('NovaCRM Deals Module', () => {
  it('computes stage groups, pipeline value, weighted forecast, and win rate', () => {
    expect(moduleKey).toBe('deals');
    expect(moduleTitle).toBe('Deals');
    expect(byStage(deals, 'Proposal')).toHaveLength(1);
    expect(pipelineValue(deals)).toBe(270000);
    expect(stageCounts(deals)).toEqual({ Proposal: 1, Negotiation: 1, Won: 1, Lost: 1 });
    // Proposal (50% of 100k = 50k) + Negotiation (75% of 80k = 60k) + Won (100% of 50k = 50k) + Lost (0) = 160k
    expect(weightedPipelineValue(deals)).toBe(160000);
    expect(computeWinRate(deals)).toBe(0.5);
  });

  it('transitions deal stages cleanly and detects deals closing soon', () => {
    const moved = moveDealStage(deals, 1, 'Lost', { lossReason: 'Timing' });
    const d1 = moved.find(d => d.id === 1);
    expect(d1.stage).toBe('Lost');
    expect(d1.probability).toBe(0);
    expect(d1.lossReason).toBe('Timing');

    expect(dealsClosingSoon(deals, 14, '2026-09-10').map(d => d.id)).toEqual([2, 1]);
  });
});
