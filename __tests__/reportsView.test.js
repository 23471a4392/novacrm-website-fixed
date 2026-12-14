import { renderReportsView, renderFunnelSvg, renderForecastSvg } from '../assets/views/reportsView.js';

describe('reportsView', () => {
  test('renders SVG funnel, quarterly forecast chart, and owner leaderboard', () => {
    const html = renderReportsView({
      settings: { currency: 'USD' },
      contacts: [{ id: 'c1', name: 'Neha' }],
      accounts: [{ id: 'a1', revenue: 500000 }],
      campaigns: [{ id: 'cp1', budget: 2000, leads: 10 }],
      deals: [
        { id: 'd1', title: 'Won Deal', value: 80000, stage: 'Won', owner: 'Priya', closeDate: '2026-11-15' },
        { id: 'd2', title: 'Pipeline Deal', value: 40000, stage: 'Proposal', probability: 50, owner: 'Rahul', closeDate: '2026-12-20' }
      ]
    });
    expect(html).toContain('Executive Reports');
    expect(html).toContain('<svg');
    expect(html).toContain('Stage Conversion Funnel');
    expect(html).toContain('Q4 2026');
    expect(html).toContain('Priya');
    expect(html).toContain('$80,000');
  });

  test('renders accessible empty fallback when quarterly forecast has no deals', () => {
    expect(renderForecastSvg([], 'USD')).toContain('No scheduled deals to forecast');
    expect(renderFunnelSvg([{ stage: 'Won', count: 1, value: 1000 }], 'USD')).toContain('Pipeline conversion funnel chart');
  });
});
