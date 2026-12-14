import { describe, it, expect } from '@jest/globals';
import { queryPaletteCommands, renderPaletteItems } from '../assets/ui/commandPalette.js';

describe('NovaCRM Command Palette', () => {
  const db = {
    contacts: [{ id: 1, name: 'Aarav Sharma', company: 'Acme Technologies' }],
    deals: [{ id: 11, name: 'Acme Expansion', company: 'Acme Technologies' }]
  };

  it('returns default navigation commands on empty query and combines record search on query', () => {
    const defaults = queryPaletteCommands(db, '');
    expect(defaults).toHaveLength(8);
    expect(defaults[0].route).toBe('#dashboard');

    const combined = queryPaletteCommands(db, 'acme');
    expect(combined.some(i => i.type === 'Contact')).toBe(true);
    expect(combined.some(i => i.type === 'Deal')).toBe(true);
  });

  it('renders accessible option markup with XSS escaping', () => {
    const html = renderPaletteItems([
      { title: '<script>x</script>', subtitle: 'Sub', route: '#contacts/1', type: 'Contact' }
    ], 0);
    expect(html).not.toContain('<script>');
    expect(html).toContain('aria-selected="true"');
    expect(renderPaletteItems([])).toContain('No matching commands');
  });
});
