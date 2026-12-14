import { describe, it, expect } from '@jest/globals';
import {
  moduleKey,
  moduleTitle,
  filterAccounts,
  classifyAccountTier,
  computeAccountHealth,
  summarizeAccounts
} from '../assets/modules/accounts.js';

const accounts = [
  { id: 'ACC-1', name: 'Acme Technologies', industry: 'Tech', employees: 600, revenue: 1500000, region: 'APAC', owner: 'Priya' },
  { id: 'ACC-2', name: 'BlueSky Retail', industry: 'Retail', employees: 150, revenue: 300000, region: 'EMEA', owner: 'Rahul' },
  { id: 'ACC-3', name: 'GreenLeaf Foods', industry: 'Manufacturing', employees: 25, revenue: 90000, region: 'NA', owner: 'Arjun' }
];

describe('NovaCRM Accounts Module', () => {
  it('filters accounts by industry, region, and search query', () => {
    expect(moduleKey).toBe('accounts');
    expect(moduleTitle).toBe('Accounts');
    expect(filterAccounts(accounts, { industry: 'Tech', region: 'APAC' })).toHaveLength(1);
    expect(filterAccounts(accounts, { search: 'bluesky' })).toHaveLength(1);
  });

  it('classifies tiers, computes health scores, and summarizes regional ARR', () => {
    expect(classifyAccountTier(accounts[0])).toBe('Enterprise');
    expect(classifyAccountTier(accounts[1])).toBe('Mid-Market');
    expect(classifyAccountTier(accounts[2])).toBe('SMB');

    const health = computeAccountHealth(accounts[0], {
      contacts: [{ company: 'Acme Technologies' }],
      deals: [{ company: 'Acme Technologies', stage: 'Won' }]
    });
    expect(health).toBe(100);

    expect(summarizeAccounts(accounts)).toEqual({
      count: 3,
      totalRevenue: 1890000,
      totalEmployees: 775,
      byRegion: { APAC: 1, EMEA: 1, NA: 1 }
    });
  });
});
