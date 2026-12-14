import { computeExecutiveKpis, forecastByQuarter, computeOwnerLeaderboard } from '../assets/services/analyticsService.js';
import { getRulesByScope, evaluateEntityPolicies, summarizeRuleset } from '../assets/services/rulesEngine.js';
import { globalSearch } from '../assets/services/searchService.js';
import { buildAlerts, markAllRead, unreadCount } from '../assets/services/notificationService.js';
import { loadCatalogSlice, normalizeCatalogRecord } from '../assets/services/catalogService.js';
import { createApiClient } from '../assets/services/apiClient.js';

describe('services edge cases and fault handling', () => {
  test('covers analytics empty states, unscheduled quarters, rules scope filtering, and global search scoring', () => {
    expect(computeExecutiveKpis({}).avgDealSize).toBe(0);
    expect(computeOwnerLeaderboard([{ stage: 'Proposal', value: 1000 }])[0].owner).toBe('Unassigned');
    expect(forecastByQuarter([{ stage: 'Lead', value: 5000 }])[0].quarter).toBe('Unscheduled');

    const rules = [
      { id: 'R1', scope: 'Deal', priority: 2, action: 'warn', enabled: true },
      { id: 'R2', scope: 'deal', priority: 1, action: 'block', enabled: false }
    ];
    expect(getRulesByScope(rules, 'deal')).toHaveLength(1);
    expect(summarizeRuleset(rules).enabledCount).toBe(1);
    expect(evaluateEntityPolicies({ priority: 'Urgent', dueDate: '' }, 'task', rules).passed).toBe(false);
    expect(evaluateEntityPolicies({}, 'contact', rules).findings).toHaveLength(2);

    expect(globalSearch({}, '')).toEqual([]);
    const hits = globalSearch({ contacts: [{ id: '1', name: 'Jane', notes: 'EnterpriseVIP' }], deals: [{ id: '2', title: 'Enterprise' }] }, 'enterprise', { types: ['deals'] });
    expect(hits).toHaveLength(1);
    expect(hits[0].entityKey).toBe('deals');
  });

  test('covers notifications read state, catalog normalization errors, and apiClient offline queue retry vs 4xx rethrow', async () => {
    const alerts = buildAlerts({
      tasks: [{ id: 't1', title: 'Overdue', priority: 'Urgent', status: 'Open', due: '2026-10-01' }],
      deals: [{ id: 'd1', title: 'Closing', stage: 'Proposal', close: '2026-12-12' }],
      tickets: [{ id: 'tk1', subject: 'Outage', severity: 'Critical', status: 'Open', slaDue: '2026-11-01' }]
    }, new Date('2026-12-10T00:00:00Z'));

    expect(unreadCount(alerts)).toBe(3);
    expect(unreadCount(markAllRead(alerts))).toBe(0);

    await expect(loadCatalogSlice('unknown_entity', 5)).rejects.toThrow(/Unknown catalog type/);
    expect(normalizeCatalogRecord('activities', { type: 'Call', subject: 'Kickoff', at: 'Today' }).text).toBe('Call: Kickoff');

    let serverStatus = 422;
    const mockFetch = async () => ({
      ok: serverStatus >= 200 && serverStatus < 300,
      status: serverStatus,
      json: async () => (serverStatus === 200 ? { ok: true } : { error: 'Validation failed' })
    });

    const api = createApiClient({ fetchImpl: mockFetch });
    serverStatus = 200;
    await expect(api.probeHealth()).resolves.toBe(true);

    serverStatus = 422;
    await expect(api.mutateWithFallback('POST', '/api/contacts', { name: '' })).rejects.toThrow(/Validation failed/);

    serverStatus = 503;
    const queued = await api.mutateWithFallback('POST', '/api/contacts', { name: 'Saved Locally' }, () => ({ id: 'local-1' }));
    expect(queued.synced).toBe(false);
    expect(api.getPendingCount()).toBe(1);

    serverStatus = 200;
    const flushed = await api.flushQueue();
    expect(flushed).toEqual({ flushed: 1, remaining: 0 });
  });
});
