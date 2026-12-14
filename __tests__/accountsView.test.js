import { renderAccountsView, renderAccountFormModal } from '../assets/views/accountsView.js';

describe('accountsView', () => {
  test('renders account tiers, health bars, and industry/region filters', () => {
    const html = renderAccountsView(
      {
        settings: { currency: 'USD' },
        contacts: [{ id: 'c1', company: 'Northstar Systems' }],
        deals: [{ id: 'd1', company: 'Northstar Systems', stage: 'Won', value: 50000 }],
        accounts: [
          { id: 'a1', name: 'Northstar Systems', industry: 'SaaS', region: 'NA', revenue: 1500000, employees: 620, website: 'https://northstar.example', owner: 'Priya' },
          { id: 'a2', name: 'Boreal Retail', industry: 'Retail', region: 'EMEA', revenue: 120000, employees: 40, owner: 'Rahul' }
        ]
      },
      { region: 'NA' }
    );
    expect(html).toContain('Northstar Systems');
    expect(html).toContain('Enterprise');
    expect(html).toContain('100');
    expect(html).not.toContain('Boreal Retail');
  });

  test('renders validation errors inside account form modal', () => {
    const modal = renderAccountFormModal({ name: '', website: 'bad-url' }, { name: 'Account name is required', website: 'Invalid website URL' });
    expect(modal).toContain('Account name is required');
    expect(modal).toContain('Invalid website URL');
  });
});
