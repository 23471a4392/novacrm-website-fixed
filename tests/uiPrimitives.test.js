import { describe, it, expect } from '@jest/globals';
import {
  badge,
  statCard,
  avatarPerson,
  tagChips,
  emptyState,
  paginationBar,
  formField,
  selectField,
  textareaField
} from '../assets/ui/components.js';

describe('NovaCRM UI Primitives', () => {
  it('escapes HTML payloads across statCard, badge, avatar, and tags', () => {
    const xss = '<img src=x onerror=alert(1)>';
    expect(badge('Won')).toContain('badge green');
    expect(badge(xss)).not.toContain('<img');
    expect(statCard(xss, 42, '+10%')).not.toContain('<img');
    expect(avatarPerson('Aarav Sharma')).toContain('>AS<');
    expect(tagChips(['VIP', xss])).toContain('tag-chip');
    expect(emptyState('Empty', 5)).toContain('colspan="5"');
  });

  it('renders accessible pagination and form controls', () => {
    const pager = paginationBar({ page: 1, totalPages: 3, totalItems: 42 });
    expect(pager).toContain('aria-label="Pagination"');
    expect(pager).toContain('disabled');

    const input = formField('cName', 'Name', 'Aarav', { required: true, error: 'Required' });
    expect(input).toContain('aria-invalid="true"');
    expect(input).toContain('role="alert"');

    const sel = selectField('cStatus', 'Status', ['Active', 'Lead'], 'Lead');
    expect(sel).toContain('<option value="Lead" selected>');

    const ta = textareaField('notes', 'Notes', '<script>');
    expect(ta).toContain('&lt;script&gt;');
  });
});
