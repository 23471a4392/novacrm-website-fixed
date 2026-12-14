/** NovaCRM Offline Queue & Sync Diagnostics Monitor */

export function formatSyncBadge({ online = false, pendingCount = 0, syncing = false, lastError = '' } = {}) {
  if (syncing) {
    return { label: 'Syncing...', tone: 'blue', detail: 'Flushing queued mutations' };
  }
  if (!online && pendingCount > 0) {
    return { label: `Offline (${pendingCount} queued)`, tone: 'yellow', detail: 'Saved locally; will sync automatically on reconnect' };
  }
  if (!online) {
    return { label: 'Local Mode', tone: 'gray', detail: lastError || 'API offline — persisted to LocalStorage' };
  }
  if (pendingCount > 0) {
    return { label: `Pending (${pendingCount})`, tone: 'yellow', detail: 'Pending mutations waiting to flush' };
  }
  return { label: 'Synced', tone: 'green', detail: 'Connected to NovaCRM API' };
}

export function getDiagnosticsSummary({ api = null, db = {}, syncState = {} } = {}) {
  const pendingCount = typeof api?.getPendingCount === 'function' ? api.getPendingCount() : Number(syncState.pendingCount || 0);
  const online = typeof api?.isOnline === 'function' ? api.isOnline() : Boolean(syncState.online);
  return {
    online,
    pendingCount,
    lastSyncAt: syncState.lastSyncAt || null,
    lastCheckedAt: syncState.lastCheckedAt || null,
    recordCounts: {
      contacts: (db.contacts || []).length,
      deals: (db.deals || []).length,
      tasks: (db.tasks || []).length,
      accounts: (db.accounts || []).length,
      quotes: (db.quotes || []).length,
      tickets: (db.tickets || []).length
    },
    storageAvailable: typeof globalThis.localStorage !== 'undefined'
  };
}

/** Create an offline sync state tracker wired to createApiClient. */
export function createOfflineMonitor({ api, onStatusChange } = {}) {
  let state = {
    online: false,
    syncing: false,
    pendingCount: 0,
    lastSyncAt: null,
    lastCheckedAt: null,
    lastError: ''
  };

  function update(patch) {
    const pendingCount = typeof api?.getPendingCount === 'function' ? api.getPendingCount() : state.pendingCount;
    state = { ...state, ...patch, pendingCount };
    onStatusChange?.({ ...state }, formatSyncBadge(state));
    return { ...state };
  }

  async function refresh() {
    try {
      const isUp = await api?.probeHealth?.();
      return update({ online: Boolean(isUp), lastCheckedAt: new Date().toISOString(), lastError: '' });
    } catch (err) {
      return update({ online: false, lastCheckedAt: new Date().toISOString(), lastError: err?.message || 'Health probe failed' });
    }
  }

  async function syncNow() {
    if (!api?.flushQueue) return { flushed: 0, remaining: state.pendingCount };
    update({ syncing: true, lastError: '' });
    try {
      const res = await api.flushQueue();
      update({
        syncing: false,
        online: Boolean(api.isOnline?.()),
        lastSyncAt: res.flushed > 0 ? new Date().toISOString() : state.lastSyncAt
      });
      return res;
    } catch (err) {
      update({ syncing: false, lastError: err?.message || 'Sync error' });
      return { flushed: 0, remaining: state.pendingCount };
    }
  }

  function getStatus() {
    return { ...state };
  }

  return { refresh, syncNow, getStatus };
}
