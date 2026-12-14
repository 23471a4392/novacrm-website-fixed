import { describe, it, expect } from '@jest/globals';
import { NAV_ITEMS, renderNotificationsPanel, renderShellHtml } from '../assets/ui/shell.js';

describe('NovaCRM Semantic UI Shell', () => {
  it('renders 12 navigation views, accessibility landmarks, count badges, and API status', () => {
    expect(NAV_ITEMS).toHaveLength(12);
    const html = renderShellHtml({
      page: 'contacts',
      company: 'Acme<script>',
      theme: 'dark',
      role: 'Manager',
      apiOnline: true,
      db: { contacts: [{ id: 1 }, { id: 2 }], deals: [] },
      alerts: [{ title: 'Overdue call', meta: 'Due yesterday', severity: 'danger', route: '#tasks/1' }]
    });

    expect(html).not.toContain('<script>');
    expect(html).toContain('Skip to main content');
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('<span class="nav-badge">2</span>');
    expect(html).toContain('>API<');
    expect(html).toContain('☀ Light');
    expect(html).toContain('Overdue call');
  });

  it('renders empty state when no notification alerts exist', () => {
    expect(renderNotificationsPanel([])).toContain('All caught up');
  });
});
