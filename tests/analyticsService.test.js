import { describe, it, expect } from '@jest/globals';
import {
  computeStageFunnel,
  computeOwnerLeaderboard,
  forecastByQuarter,
  computeExecutiveKpis
} from '../assets/services/analyticsService.js';

const db = {
  contacts: [{ id: 1 }, { id: 2 }],
  deals: [
    { id: 1, stage: 'Won', value: 100000, owner: 'Priya', close: '2026-09-10' },
    { id: 2, stage: 'Proposal', value: 60000, owner: 'Rahul', close: '2026-10-15' },
    { id: 3, stage: 'Lost', value: 40000, owner: 'Arjun', close: '2026-09-05' }
  ]
};

describe('NovaCRM Analytics Service', () => {
  it('computes stage funnel, owner leaderboard, and quarterly forecast', () => {
    const funnel = computeStageFunnel(db.deals);
    expect(funnel.find(f => f.stage === 'Won').value).toBe(100000);

    const board = computeOwnerLeaderboard(db.deals);
    expect(board[0].owner).toBe('Priya');
    expect(board[0].wonRevenue).toBe(100000);

    const forecast = forecastByQuarter(db.deals);
    expect(forecast.map(f => f.quarter)).toEqual(['Q3 2026', 'Q4 2026']);
    expect(forecast[1].weighted).toBe(30000);
  });

  it('computes executive KPIs', () => {
    const kpis = computeExecutiveKpis(db);
    expect(kpis.totalContacts).toBe(2);
    expect(kpis.openDealsCount).toBe(1);
    expect(kpis.openPipeline).toBe(60000);
    expect(kpis.wonRevenue).toBe(100000);
    expect(kpis.winRate).toBe(0.5);
  });
});
