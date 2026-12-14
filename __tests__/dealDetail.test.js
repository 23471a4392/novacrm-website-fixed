import { renderDealDetailDrawer } from '../assets/views/dealDetail.js';
import { renderContactDetailDrawer } from '../assets/views/contactDetail.js';

describe('dealDetail drawer & shared notes section', () => {
  test('renders deal 360 drawer with stage buttons, linked contact, quotes, and notes', () => {
    const html = renderDealDetailDrawer(
      { id: 'd1', title: 'Cloud CRM Rollout', stage: 'Proposal', value: 100000, probability: 50, owner: 'Priya', contactId: 'c1', closeDate: '2026-12-30' },
      {
        contacts: [{ id: 'c1', name: 'Meera Iyer', company: 'Vanguard Ltd', email: 'meera@vanguard.example' }],
        quotes: [{ id: 'q1', number: 'Q-2026-01', dealId: 'd1', total: 100000, status: 'Sent' }],
        notes: [{ id: 'n1', entityType: 'deal', entityId: 'd1', author: 'Priya', body: 'Reviewed MSA redlines', createdAt: new Date().toISOString() }]
      },
      { currency: 'USD' }
    );
    expect(html).toContain('Cloud CRM Rollout');
    expect(html).toContain('data-stage="Negotiation"');
    expect(html).toContain('Meera Iyer');
    expect(html).toContain('Q-2026-01');
    expect(html).toContain('Reviewed MSA redlines');
  });

  test('renders fallback when deal missing and reuses shared notes section in contactDetail', () => {
    expect(renderDealDetailDrawer(null)).toContain('Deal not found');
    const cHtml = renderContactDetailDrawer({ id: 'c1', name: 'Kiran', status: 'Active' }, { notes: [] }, { currency: 'USD' });
    expect(cHtml).toContain('data-note-form="contact"');
  });
});
