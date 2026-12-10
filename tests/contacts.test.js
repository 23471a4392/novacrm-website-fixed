import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  filterByStatus,
  searchContacts,
  filterContacts,
  computeLeadScore,
  findDuplicateContacts,
  bulkUpdateStatus,
  collectAllTags
} from '../assets/modules/contacts.js';

const contacts = [
  { id: 1, name: 'Aarav Sharma', company: 'Acme', email: 'aarav@acme.example', phone: '+91 98765 10001', status: 'Active', owner: 'Priya', source: 'Referral', tags: ['Enterprise', 'Hot'] },
  { id: 2, name: 'Diya Reddy', company: 'BlueSky', email: 'diya@bluesky.example', phone: '', status: 'Lead', owner: 'Rahul', source: 'Website', tags: ['Retail'] },
  { id: 3, name: 'Kabir Khan', company: 'Vertex', email: 'AARAV@acme.example', phone: '+91 98765 10003', status: 'Inactive', owner: 'Priya', source: 'LinkedIn', tags: ['SaaS', 'Enterprise'] }
];

describe('NovaCRM Contacts Module', () => {
  it('filters by status, multi-facet criteria, and search query', () => {
    expect(moduleKey).toBe('contacts');
    expect(moduleTitle).toBe('Contacts');
    expect(filterByStatus(contacts, 'Active')).toHaveLength(1);
    expect(searchContacts(contacts, 'bluesky')).toHaveLength(1);
    expect(filterContacts(contacts, { owner: 'Priya', tag: 'Enterprise' })).toHaveLength(2);
    expect(filterContacts(contacts, { status: 'Lead', search: 'diya' })).toHaveLength(1);
  });

  it('computes lead score, detects duplicate emails, updates bulk status, and collects tags', () => {
    expect(computeLeadScore(contacts[0])).toBeGreaterThan(computeLeadScore(contacts[1]));
    expect(findDuplicateContacts(contacts, 'aarav@acme.example')).toHaveLength(2);
    const updated = bulkUpdateStatus(contacts, [2, 3], 'Active');
    expect(updated.filter(c => c.status === 'Active')).toHaveLength(3);
    expect(collectAllTags(contacts)).toEqual(['Enterprise', 'Hot', 'Retail', 'SaaS']);
  });
});
