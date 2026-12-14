import { describe, it, expect } from '@jest/globals';
import { globalSearch } from '../assets/services/searchService.js';

const db = {
  contacts: [{ id: 1, name: 'Aarav Sharma', company: 'Acme Technologies', email: 'aarav@acme.example' }],
  deals: [{ id: 11, name: 'Acme Expansion', company: 'Acme Technologies', stage: 'Proposal' }],
  tasks: [{ id: 21, title: 'Call Acme decision maker', owner: 'Priya' }],
  accounts: [{ id: 'ACC-1', name: 'Acme', industry: 'Tech' }],
  products: [{ id: 'PRD-1', name: 'CRM Seat', sku: 'SKU-ACME' }]
};

describe('NovaCRM Global Search Service', () => {
  it('ranks exact and prefix matches above substring matches across entities', () => {
    const res = globalSearch(db, 'acme');
    expect(res.length).toBe(5);
    expect(res[0].type).toBe('Account');
    expect(res[0].score).toBe(100);
    expect(res[1].route).toBe('#deals/11');
  });

  it('supports entity type filtering, limit bounds, and empty queries', () => {
    expect(globalSearch(db, '')).toEqual([]);
    const onlyContacts = globalSearch(db, 'acme', { types: ['contacts'], limit: 5 });
    expect(onlyContacts).toHaveLength(1);
    expect(onlyContacts[0].entityKey).toBe('contacts');
  });
});
