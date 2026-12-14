/** NovaCRM Frontend API Client with Offline LocalStorage Fallback & Sync Queue */

export function createApiClient(options = {}) {
  const baseUrl = String(options.baseUrl || '').replace(/\/$/, '');
  const fetchImpl = options.fetchImpl || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
  let token = options.token || '';
  let role = options.role || 'Admin';
  let online = false;
  const pendingQueue = [];

  function setAuth({ token: nextToken, role: nextRole } = {}) {
    if (nextToken !== undefined) token = nextToken;
    if (nextRole !== undefined) role = nextRole;
  }

  async function request(method, path, body = null) {
    if (!fetchImpl) throw new Error('Fetch unavailable');
    const headers = { 'Content-Type': 'application/json', 'X-NovaCRM-Role': role };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  async function probeHealth() {
    try {
      const health = await request('GET', '/api/health');
      online = Boolean(health && health.ok);
      return online;
    } catch {
      online = false;
      return false;
    }
  }

  async function mutateWithFallback(method, path, payload, localApply) {
    const localResult = localApply ? localApply() : payload;
    if (!online || !fetchImpl) {
      pendingQueue.push({ method, path, payload, queuedAt: Date.now() });
      return { synced: false, data: localResult };
    }
    try {
      const remote = await request(method, path, payload);
      return { synced: true, data: remote };
    } catch (err) {
      if (err.status >= 400 && err.status < 500) throw err;
      online = false;
      pendingQueue.push({ method, path, payload, queuedAt: Date.now() });
      return { synced: false, data: localResult };
    }
  }

  async function flushQueue() {
    if (!pendingQueue.length) return { flushed: 0, remaining: 0 };
    const isUp = await probeHealth();
    if (!isUp) return { flushed: 0, remaining: pendingQueue.length };
    let flushed = 0;
    while (pendingQueue.length) {
      const op = pendingQueue[0];
      await request(op.method, op.path, op.payload);
      pendingQueue.shift();
      flushed++;
    }
    return { flushed, remaining: 0 };
  }

  return {
    setAuth,
    request,
    probeHealth,
    mutateWithFallback,
    flushQueue,
    isOnline: () => online,
    getPendingCount: () => pendingQueue.length
  };
}
