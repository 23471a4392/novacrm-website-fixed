import { renderActivitiesView } from '../assets/views/activitiesView.js';

describe('activitiesView', () => {
  const sampleDb = {
    settings: { role: 'Admin' },
    activities: [{ type: 'Call', text: 'Reviewed Q4 renewal pricing with CFO', time: '2h ago' }],
    auditLog: [
      {
        id: 'AUD-1',
        timestamp: new Date().toISOString(),
        actor: 'Priya',
        role: 'Admin',
        action: 'update',
        entityType: 'deals',
        entityId: 'd1',
        summary: 'Moved deal to Won',
        diff: { stage: { from: 'Negotiation', to: 'Won' } }
      }
    ]
  };

  test('renders timeline tab with activity form and allows Admin audit tab', () => {
    const timelineHtml = renderActivitiesView(sampleDb, { tab: 'timeline' });
    expect(timelineHtml).toContain('Reviewed Q4 renewal pricing with CFO');
    expect(timelineHtml).toContain('data-action-form="logActivity"');
    expect(timelineHtml).toContain('RBAC Audit Log');

    const auditHtml = renderActivitiesView(sampleDb, { tab: 'audit' });
    expect(auditHtml).toContain('Moved deal to Won');
    expect(auditHtml).toContain('stage');
  });

  test('hides audit tab for Rep role without audit read permission', () => {
    const html = renderActivitiesView({ ...sampleDb, settings: { role: 'Rep' } }, { tab: 'audit' });
    expect(html).not.toContain('Moved deal to Won');
    expect(html).toContain('Read-Only Denied');
  });
});
