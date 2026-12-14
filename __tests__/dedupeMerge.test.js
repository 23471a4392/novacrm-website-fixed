import {
  findContactDuplicateGroups,
  findAccountDuplicateGroups,
  mergeContactRecords,
  mergeAccountRecords,
  mergeContactsInWorkspace
} from '../assets/services/dedupeMergeService.js';

describe('dedupeMergeService', () => {
  test('clusters duplicate contacts by email and accounts by domain', () => {
    const contactGroups = findContactDuplicateGroups([
      { id: 'c1', name: 'Asha', email: 'Asha@Apex.com' },
      { id: 'c2', name: 'Asha R', email: 'asha@apex.com' },
      { id: 'c3', name: 'Unique', email: 'unique@beta.com' }
    ]);
    expect(contactGroups).toHaveLength(1);
    expect(contactGroups[0].count).toBe(2);

    const accGroups = findAccountDuplicateGroups([
      { id: 'a1', name: 'Apex', website: 'https://www.apex.io' },
      { id: 'a2', name: 'Apex Inc', website: 'http://apex.io/about' }
    ]);
    expect(accGroups).toHaveLength(1);
  });

  test('merges contacts/accounts safely and rewires workspace deals and notes', () => {
    const mergedAcc = mergeAccountRecords({ id: 'a1', name: 'Apex', revenue: 1000, notes: 'Tier 1' }, { id: 'a2', revenue: 5000, employees: 120, notes: 'SOC2' });
    expect(mergedAcc.revenue).toBe(5000);
    expect(mergedAcc.notes).toBe('Tier 1 | SOC2');

    const directMerge = mergeContactRecords({ id: 'c1', name: 'Asha', tags: ['VIP'] }, { id: 'c2', phone: '9876543210', tags: ['VIP', 'Inbound'] });
    expect(directMerge.tags).toEqual(['VIP', 'Inbound']);
    expect(directMerge.phone).toBe('9876543210');

    const nextDb = mergeContactsInWorkspace(
      {
        contacts: [{ id: 'c1', name: 'Asha', email: 'a@x.com', status: 'Active' }, { id: 'c2', name: 'Asha Dup', email: 'a@x.com', phone: '99999999' }],
        deals: [{ id: 'd1', contactId: 'c2' }],
        notes: [{ id: 'n1', entityType: 'contact', entityId: 'c2', body: 'Call log' }]
      },
      'c1',
      'c2'
    );
    expect(nextDb.contacts).toHaveLength(1);
    expect(nextDb.deals[0].contactId).toBe('c1');
    expect(nextDb.notes[0].entityId).toBe('c1');
  });
});
