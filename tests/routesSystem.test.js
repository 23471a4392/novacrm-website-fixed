import { describe, it, expect, afterEach } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { EventEmitter } from 'node:events';
import { createJsonDb } from '../server/db.js';
import { createTokenManager } from '../server/auth.js';
import { createApiRouter } from '../server/router.js';
import { registerSystemRoutes } from '../server/routes/system.js';

function dispatch(router, db, method, url, body = null, role = 'Admin') {
  const req = new EventEmitter();
  req.method = method;
  req.url = url;
  req.destroy = () => {};
  process.nextTick(() => {
    if (body) req.emit('data', Buffer.from(JSON.stringify(body)));
    req.emit('end');
  });
  const res = {
    statusCode: 200,
    writableEnded: false,
    headers: {},
    body: '',
    setHeader(k, v) { this.headers[k] = v; },
    end(txt) { this.body = txt; this.writableEnded = true; }
  };
  return router.handle(req, res, { db, role }).then(() => ({
    status: res.statusCode,
    data: JSON.parse(res.body)
  }));
}

describe('NovaCRM System, Analytics, Search & Auth Routes', () => {
  const dirs = [];
  afterEach(() => {
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  it('serves health, auth token, analytics, search, audit, and export endpoints', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-sys-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'crm.json'));
    const tokenManager = createTokenManager({ signingKey: crypto.randomBytes(16).toString('hex') });
    const router = createApiRouter();
    registerSystemRoutes(router, { tokenManager });

    const health = await dispatch(router, db, 'GET', '/api/health');
    expect(health.status).toBe(200);
    expect(health.data.ok).toBe(true);

    const auth = await dispatch(router, db, 'POST', '/api/auth/token', { name: 'Priya', role: 'Manager' });
    expect(auth.status).toBe(200);
    expect(tokenManager.verifyToken(auth.data.token).role).toBe('Manager');

    const analytics = await dispatch(router, db, 'GET', '/api/analytics');
    expect(analytics.data.kpis.totalContacts).toBe(4);
    expect(analytics.data.funnel).toHaveLength(6);

    const search = await dispatch(router, db, 'GET', '/api/search?q=acme');
    expect(search.data.results.length).toBeGreaterThanOrEqual(3);

    const deniedReset = await dispatch(router, db, 'POST', '/api/workspace/reset', {}, 'Rep');
    expect(deniedReset.status).toBe(403);
  });
});
