import { createOfflineMonitor, formatSyncBadge, getDiagnosticsSummary } from '../assets/core/offline.js';

describe('offline telemetry monitor', () => {
  test('formats sync badges across syncing, offline queued, local, and synced states', () => {
    expect(formatSyncBadge({ syncing: true }).tone).toBe('blue');
    expect(formatSyncBadge({ online: false, pendingCount: 3 }).label).toContain('3 queued');
    expect(formatSyncBadge({ online: false, pendingCount: 0 }).label).toBe('Local Mode');
    expect(formatSyncBadge({ online: true, pendingCount: 0 }).tone).toBe('green');
  });

  test('tracks health refresh, flushes pending mutations, and summarizes diagnostics', async () => {
    let pending = 2;
    let online = false;
    const api = {
      probeHealth: async () => { online = true; return true; },
      isOnline: () => online,
      getPendingCount: () => pending,
      flushQueue: async () => { pending = 0; return { flushed: 2, remaining: 0 }; }
    };

    const changes = [];
    const monitor = createOfflineMonitor({ api, onStatusChange: (_s, b) => changes.push(b.label) });
    await monitor.refresh();
    const res = await monitor.syncNow();

    expect(res).toEqual({ flushed: 2, remaining: 0 });
    expect(monitor.getStatus().lastSyncAt).toBeTruthy();
    expect(changes).toContain('Synced');

    const summary = getDiagnosticsSummary({ api, db: { contacts: [{ id: '1' }], deals: [] }, syncState: monitor.getStatus() });
    expect(summary.online).toBe(true);
    expect(summary.recordCounts.contacts).toBe(1);
  });
});
