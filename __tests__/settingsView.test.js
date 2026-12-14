import { renderSettingsView, renderImportModalHtml } from '../assets/views/settingsView.js';

describe('settingsView', () => {
  test('renders settings preferences, RBAC capabilities, and policy inspector', () => {
    const html = renderSettingsView(
      {
        settings: { company: 'Apex Corp', currency: 'USD', theme: 'dark', role: 'Manager', pageSize: 25 },
        deals: [{ id: 'd1', title: 'Big Deal', value: 90000, stage: 'Proposal', closeDate: '' }]
      },
      [{ id: 'R1', scope: 'deal', action: 'warn', priority: 1, enabled: true }]
    );
    expect(html).toContain('Apex Corp');
    expect(html).toContain('Manager');
    expect(html).toContain('DEAL_HIGH_VALUE_NO_CLOSE');
    expect(html).toContain('Load 25-Record Starter Pack');
  });

  test('renders dry-run import summary and commit action when preview exists', () => {
    const html = renderImportModalHtml({ valid: [{ name: 'Asha' }], invalid: [], duplicates: [{ email: 'x@y.com' }] }, 'contacts');
    expect(html).toContain('Valid: 1');
    expect(html).toContain('Duplicates Skipped: 1');
    expect(html).toContain('data-action="commitImport"');
  });
});
