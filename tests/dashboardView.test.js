import { describe, it, expect } from '@jest/globals';
import { renderDashboardView } from '../assets/views/dashboardView.js';

describe('NovaCRM Dashboard View', () => {
  it('renders KPIs, stage chart, priority tasks, and escaped activities', () => {
    const html = renderDashboardView({
      contacts: [{ id: 1, name: 'Aarav' }],
      accounts: [{ id: 1, name: 'Acme' }],
      deals: [
        { id: 11, name: 'Acme Deal', value: 50000, stage: 'Proposal', close: '2026-09-20' },
        { id: 12, name: 'Won Deal', value: 80000, stage: 'Won', close: '2026-09-01' }
      ],
      tasks: [{ id: 21, title: 'Call VP', owner: 'Priya', due: '2026-09-15', priority: 'Urgent', status: 'Open' }],
      activities: [{ id: 31, text: '<script>xss</script>Updated deal', time: 'Just now' }]
    }, { currency: 'USD' });

    expect(html).toContain('Dashboard');
    expect(html).toContain('$50,000');
    expect(html).toContain('$80,000');
    expect(html).toContain('Pipeline Stage Distribution');
    expect(html).not.toContain('<script>');
  });
});
