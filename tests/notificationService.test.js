import { describe, it, expect } from '@jest/globals';
import { buildAlerts, markAllRead, unreadCount } from '../assets/services/notificationService.js';

describe('NovaCRM Notification Service', () => {
  it('generates prioritized alerts for overdue tasks, closing deals, and breached tickets', () => {
    const db = {
      tasks: [{ id: 21, title: 'Call Acme', owner: 'Priya', due: '2026-09-01', priority: 'High', status: 'Open' }],
      deals: [{ id: 11, name: 'Acme Expansion', stage: 'Proposal', close: '2026-09-14' }],
      tickets: [{ id: 5, subject: 'API 500', severity: 'Critical', status: 'Open', slaDue: '2026-09-08' }]
    };

    const alerts = buildAlerts(db, '2026-09-10');
    expect(alerts).toHaveLength(3);
    expect(alerts.map(a => a.type)).toEqual(['task', 'deal', 'ticket']);
    expect(unreadCount(alerts)).toBe(3);

    const cleared = markAllRead(alerts);
    expect(unreadCount(cleared)).toBe(0);
  });
});
