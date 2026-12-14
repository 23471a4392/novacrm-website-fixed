import { renderTicketsView, renderTicketFormModal } from '../assets/views/ticketsView.js';

describe('ticketsView', () => {
  test('renders support tickets with SLA breach indicator and resolve action', () => {
    const html = renderTicketsView(
      {
        tickets: [
          { id: 'tk1', subject: 'SSO SAML login timeout', company: 'Apex Corp', severity: 'Critical', status: 'Open', slaDue: '2026-11-01', assignee: 'Priya' },
          { id: 'tk2', subject: 'Export CSV encoding tweak', company: 'Beacon Co', severity: 'Low', status: 'Resolved', slaDue: '2026-11-02', assignee: 'Rahul', resolutionNote: 'UTF-8 BOM applied' }
        ]
      },
      { referenceDate: new Date('2026-12-10T00:00:00Z') }
    );
    expect(html).toContain('SSO SAML login timeout');
    expect(html).toContain('SLA Breached');
    expect(html).toContain('data-action="resolveTicket"');
    expect(html).toContain('UTF-8 BOM applied');
  });

  test('renders ticket modal validation error and severity choices', () => {
    const modal = renderTicketFormModal(null, { subject: 'Subject is required' });
    expect(modal).toContain('Subject is required');
    expect(modal).toContain('Critical');
  });
});
