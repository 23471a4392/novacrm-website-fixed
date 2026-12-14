import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  computeSlaDueDate,
  isSlaBreached,
  filterTickets,
  resolveTicket
} from '../assets/modules/tickets.js';

describe('NovaCRM Support Tickets Module', () => {
  it('computes SLA due dates by severity and detects SLA breaches', () => {
    expect(moduleKey).toBe('tickets');
    expect(moduleTitle).toBe('Tickets');
    expect(computeSlaDueDate('Critical', '2026-09-04')).toBe('2026-09-07'); // Fri + 1 business day = Mon
    expect(computeSlaDueDate('High', '2026-09-07')).toBe('2026-09-09');

    const openBreached = { id: 1, status: 'Open', slaDue: '2026-09-08' };
    const resolved = { id: 2, status: 'Resolved', slaDue: '2026-09-08' };
    expect(isSlaBreached(openBreached, '2026-09-10')).toBe(true);
    expect(isSlaBreached(resolved, '2026-09-10')).toBe(false);
  });

  it('filters tickets and transitions status on resolution', () => {
    const tickets = [
      { id: 1, subject: 'SSO login fails', company: 'Acme', severity: 'Critical', status: 'Open', assignee: 'Priya' },
      { id: 2, subject: 'CSV export column', company: 'BlueSky', severity: 'Low', status: 'In Progress', assignee: 'Rahul' }
    ];
    expect(filterTickets(tickets, { severity: 'Critical', search: 'sso' })).toHaveLength(1);
    const resolved = resolveTicket(tickets, 1, 'Rotated SAML cert');
    expect(resolved[0].status).toBe('Resolved');
    expect(resolved[0].resolutionNote).toBe('Rotated SAML cert');
  });
});
