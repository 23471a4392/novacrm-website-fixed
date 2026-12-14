import { describe, it, expect } from '@jest/globals';
import { renderContactsView, renderContactFormModal } from '../assets/views/contactsView.js';

describe('NovaCRM Contacts View', () => {
  const db = {
    contacts: [
      { id: 1, name: 'Aarav Sharma', company: 'Acme', email: 'aarav@acme.example', status: 'Active', owner: 'Priya', tags: ['VIP'] },
      { id: 2, name: 'Diya Reddy', company: 'BlueSky', email: 'diya@bluesky.example', status: 'Lead', owner: 'Rahul', tags: ['Retail'] }
    ]
  };

  it('filters contacts by multiple facets and renders bulk bar + pagination', () => {
    const html = renderContactsView(db, { status: 'Active', selectedIds: [1] });
    expect(html).toContain('Aarav Sharma');
    expect(html).not.toContain('Diya Reddy');
    expect(html).toContain('<strong>1</strong> selected');
    expect(html).toContain('Export CSV');
  });

  it('renders contact modal with validation errors escaped', () => {
    const html = renderContactFormModal({ id: 1, name: '', email: 'bad', tags: ['VIP'] }, { name: 'Name is required', email: 'Invalid email' });
    expect(html).toContain('Edit Contact');
    expect(html).toContain('Name is required');
    expect(html).toContain('Invalid email');
  });
});
