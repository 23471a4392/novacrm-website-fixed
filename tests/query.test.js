import { describe, it, expect } from '@jest/globals';
import { matchesQuery, applyFacets, sortItems, paginate, queryCollection } from '../assets/utils/query.js';

const sample = [
  { id: 1, name: 'Aarav', status: 'Active', owner: 'Priya', value: 500, tags: ['Enterprise'] },
  { id: 2, name: 'Diya', status: 'Active', owner: 'Rahul', value: 1200, tags: ['Retail'] },
  { id: 3, name: 'Kabir', status: 'Lead', owner: 'Priya', value: 300, tags: ['SaaS', 'Enterprise'] },
  { id: 4, name: 'Meera', status: 'Inactive', owner: 'Arjun', value: 800, tags: ['SMB'] }
];

describe('NovaCRM Query & Pagination Engine', () => {
  it('matches text queries across specified fields and tag arrays', () => {
    expect(matchesQuery(sample[2], 'saas', ['tags'])).toBe(true);
    expect(matchesQuery(sample[2], 'priya', ['name'])).toBe(false);
    expect(matchesQuery(sample[0], '')).toBe(true);
  });

  it('filters by multi-facet criteria and sorts deterministically', () => {
    const filtered = applyFacets(sample, { owner: 'Priya', tags: 'enterprise' });
    expect(filtered.map(x => x.id)).toEqual([1, 3]);

    const sortedDesc = sortItems(sample, 'value', 'desc');
    expect(sortedDesc.map(x => x.id)).toEqual([2, 4, 1, 3]);
  });

  it('paginates with clamped page bounds and executes full queryCollection pipeline', () => {
    const pageOut = paginate(sample, 99, 2);
    expect(pageOut.page).toBe(2);
    expect(pageOut.totalPages).toBe(2);
    expect(pageOut.items).toHaveLength(2);
    expect(pageOut.hasPrev).toBe(true);
    expect(pageOut.hasNext).toBe(false);

    const res = queryCollection(sample, {
      facets: { status: 'Active' },
      sortBy: 'value',
      sortDir: 'desc',
      page: 1,
      pageSize: 1
    });
    expect(res.totalItems).toBe(2);
    expect(res.items[0].name).toBe('Diya');
  });
});
