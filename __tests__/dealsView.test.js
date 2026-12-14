import { renderDealsView, renderDealFormModal } from '../assets/views/dealsView.js';

describe('dealsView', () => {
  const sampleDb = {
    settings: { currency: 'USD' },
    contacts: [{ id: 'c1', name: 'Asha Rao' }],
    deals: [
      { id: 'd1', title: 'Enterprise Suite', contactId: 'c1', value: 120000, stage: 'Proposal', probability: 50, owner: 'Priya', closeDate: '2026-12-20' },
      { id: 'd2', title: 'Old Pilot', contactId: 'c1', value: 15000, stage: 'Lost', probability: 0, owner: 'Rahul', closeDate: '2026-10-01' }
    ]
  };

  test('renders Kanban columns hiding Lost by default and reveals Lost when toggled', () => {
    const html = renderDealsView(sampleDb, { showLost: false });
    expect(html).toContain('Deals Pipeline');
    expect(html).toContain('Enterprise Suite');
    expect(html).toContain('Asha Rao');
    expect(html).not.toContain('data-stage="Lost"');

    const withLost = renderDealsView(sampleDb, { showLost: true });
    expect(withLost).toContain('data-stage="Lost"');
    expect(withLost).toContain('Old Pilot');
  });

  test('escapes XSS payloads and renders deal form validation errors', () => {
    const html = renderDealsView({ settings: { currency: 'USD' }, contacts: [], deals: [{ id: 'dx', title: '<img src=x>', value: 100, stage: 'Lead', owner: 'Priya' }] });
    expect(html).toContain('&lt;img src=x&gt;');
    expect(html).not.toContain('<img src=x>');

    const modal = renderDealFormModal({ id: 'd1', title: '', stage: 'Proposal', owner: 'Priya' }, sampleDb.contacts, { title: 'Title is required' });
    expect(modal).toContain('Title is required');
    expect(modal).toContain('Edit Deal');
  });
});
