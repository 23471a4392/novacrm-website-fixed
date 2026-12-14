import { describe, it, expect } from '@jest/globals';
import { renderContactDetailDrawer } from '../assets/views/contactDetail.js';

describe('NovaCRM Contact 360 Detail Drawer', () => {
  it('renders linked deals, email template preview, and threaded pinned notes', () => {
    const contact = { id: 1, name: 'Aarav Sharma', company: 'Acme Technologies', email: 'aarav@acme.example', status: 'Active', owner: 'Priya', tags: ['VIP'] };
    const db = {
      deals: [{ id: 11, name: 'Acme Expansion', company: 'Acme Technologies', value: 125000, stage: 'Proposal', close: '2026-09-20' }],
      notes: [{ id: 'N1', entityType: 'contact', entityId: '1', author: 'Priya', body: 'Executive intro', pinned: true, createdAt: new Date().toISOString() }]
    };

    const html = renderContactDetailDrawer(contact, db, { currency: 'USD' }, 'tpl-proposal');
    expect(html).toContain('Aarav Sharma');
    expect(html).toContain('Acme Expansion');
    expect(html).toContain('$125,000');
    expect(html).toContain('Next steps on Acme Expansion');
    expect(html).toContain('Executive intro');
    expect(html).toContain('📌');
  });
});
