import { describe, it, expect, jest } from '@jest/globals';
import { createApiClient } from '../assets/services/apiClient.js';

describe('NovaCRM Frontend API Client', () => {
  it('queues offline mutations and flushes when backend becomes available', async () => {
    let serverUp = false;
    const fetchMock = jest.fn(async (url, opts) => {
      if (!serverUp) throw new Error('ECONNREFUSED');
      if (url.endsWith('/api/health')) {
        return { ok: true, status: 200, json: async () => ({ ok: true }) };
      }
      return { ok: true, status: 201, json: async () => ({ id: 99, ...JSON.parse(opts.body) }) };
    });

    const client = createApiClient({ fetchImpl: fetchMock, role: 'Admin' });
    expect(await client.probeHealth()).toBe(false);

    const offlineRes = await client.mutateWithFallback('POST', '/api/contacts', { name: 'Offline' }, () => ({ id: 1, name: 'Offline' }));
    expect(offlineRes.synced).toBe(false);
    expect(client.getPendingCount()).toBe(1);

    serverUp = true;
    const flushed = await client.flushQueue();
    expect(flushed).toEqual({ flushed: 1, remaining: 0 });
    expect(client.isOnline()).toBe(true);
  });

  it('propagates 4xx validation/RBAC errors instead of swallowing them', async () => {
    const fetchMock = jest.fn(async (url) => {
      if (url.endsWith('/api/health')) return { ok: true, status: 200, json: async () => ({ ok: true }) };
      return { ok: false, status: 403, json: async () => ({ error: 'Forbidden' }) };
    });
    const client = createApiClient({ fetchImpl: fetchMock, role: 'Viewer' });
    await client.probeHealth();
    await expect(client.mutateWithFallback('DELETE', '/api/contacts/1', null)).rejects.toThrow(/Forbidden/);
  });
});
