import { describe, it, expect } from '@jest/globals';
import {
  DEFAULT_TEMPLATES,
  extractTemplateVariables,
  renderTemplate
} from '../assets/modules/templates.js';

describe('NovaCRM Email Templates Module', () => {
  it('extracts merge-tag placeholders and renders full or partial context', () => {
    expect(DEFAULT_TEMPLATES).toHaveLength(3);
    const vars = extractTemplateVariables(DEFAULT_TEMPLATES[0].body);
    expect(vars).toEqual(['name', 'company', 'owner']);

    const full = renderTemplate(DEFAULT_TEMPLATES[0], {
      name: 'Aarav',
      company: 'Acme Technologies',
      owner: 'Priya'
    });
    expect(full.subject).toBe('Quick intro for Acme Technologies');
    expect(full.body).toContain('Hi Aarav,');
    expect(full.unresolved).toEqual([]);

    const partial = renderTemplate(DEFAULT_TEMPLATES[1], { name: 'Diya' });
    expect(partial.unresolved).toEqual(['dealName', 'company', 'owner']);
  });
});
