import { filterContacts, computeLeadScore, findDuplicateContacts, collectAllTags } from '../assets/modules/contacts.js';
import { byStage, weightedPipelineValue, computeWinRate, moveDealStage, dealsClosingSoon } from '../assets/modules/deals.js';
import { openTasks, overdueTasks, taskSummary } from '../assets/modules/tasks.js';
import { classifyAccountTier, computeAccountHealth, summarizeAccounts } from '../assets/modules/accounts.js';
import { computeTieredUnitPrice, findBySku, summarizeProducts } from '../assets/modules/products.js';
import { costPerLead, estimateCampaignRoi, summarizeCampaigns } from '../assets/modules/campaigns.js';
import { calculateQuoteTotals, transitionQuoteStatus } from '../assets/modules/quotes.js';
import { computeSlaDueDate, isSlaBreached, resolveTicket } from '../assets/modules/tickets.js';
import { addNote, getNotesForEntity } from '../assets/modules/notes.js';
import { DEFAULT_TEMPLATES, renderTemplate } from '../assets/modules/templates.js';

describe('domain modules edge cases', () => {
  test('handles null/empty collections without throwing across CRM modules', () => {
    expect(filterContacts(null, { search: 'foo' })).toEqual([]);
    expect(collectAllTags(null)).toEqual([]);
    expect(byStage(undefined, 'Won')).toEqual([]);
    expect(weightedPipelineValue(null)).toBe(0);
    expect(computeWinRate([])).toBe(0);
    expect(dealsClosingSoon(null)).toEqual([]);
    expect(openTasks(null)).toEqual([]);
    expect(overdueTasks(undefined)).toEqual([]);
    expect(taskSummary([])).toEqual({ total: 0, open: 0, done: 0, overdue: 0 });
    expect(summarizeAccounts(null)).toEqual({ count: 0, totalRevenue: 0, totalEmployees: 0, byRegion: {} });
    expect(summarizeProducts([])).toEqual({ total: 0, activeCount: 0, avgPrice: 0, byCategory: {} });
    expect(summarizeCampaigns(null).avgCpl).toBe(0);
  });

  test('validates boundary math for scoring, tiers, discounts, SLAs, notes, and templates', () => {
    expect(computeLeadScore({ email: 'a@b.c', phone: '1234567', company: 'X', status: 'Active', source: 'Referral', tags: ['1', '2', '3'] })).toBe(100);
    expect(findDuplicateContacts([{ id: '1', email: 'A@B.com' }], '')).toEqual([]);
    expect(moveDealStage([{ id: '1', stage: 'Lead' }], '1', 'Lost', { lossReason: 'Budget' })[0].lossReason).toBe('Budget');

    expect(classifyAccountTier({ revenue: 100, employees: 5 })).toBe('SMB');
    expect(computeAccountHealth({ name: 'X' }, { deals: [], contacts: [] })).toBe(40);
    expect(computeTieredUnitPrice(-50, 0)).toBe(0);
    expect(findBySku([{ sku: 'ABC-1' }], ' abc-1 ')).toEqual({ sku: 'ABC-1' });
    expect(costPerLead({ budget: 500, leads: 0 })).toBeNull();
    expect(estimateCampaignRoi({ budget: 0, leads: 5 })).toBe(0);

    expect(calculateQuoteTotals([{ qty: -3, unitPrice: 100 }], 200, 150)).toEqual({ subtotal: 0, discountAmount: 0, taxAmount: 0, total: 0 });
    expect(transitionQuoteStatus([{ id: 'q1', status: 'Draft' }], 'q1', 'Unknown')).toEqual([{ id: 'q1', status: 'Draft' }]);

    expect(computeSlaDueDate('Critical', '2026-12-11')).toBe('2026-12-14');
    expect(isSlaBreached({ status: 'Closed', slaDue: '2020-01-01' })).toBe(false);
    expect(resolveTicket([{ id: 'tk1', status: 'Open' }], 'tk1')[0].resolutionNote).toBe('Resolved');

    expect(() => addNote([], { entityType: 'contact', entityId: '1', body: '  ' })).toThrow();
    expect(getNotesForEntity([{ entityType: 'deal', entityId: '1', pinned: false, createdAt: '2026-01-01' }], 'deal', '1')).toHaveLength(1);

    const rendered = renderTemplate(DEFAULT_TEMPLATES[0], { name: 'Asha' });
    expect(rendered.unresolved).toContain('company');
    expect(rendered.body).toContain('Hi Asha');
  });
});
