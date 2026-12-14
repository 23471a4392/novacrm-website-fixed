import { describe, it, expect, afterEach } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createJsonDb } from '../server/db.js';
import { createApiRouter } from '../server/router.js';
import { registerDealRoutes } from '../server/routes/deals.js';

function dispatch(router, db, method, url, body = null) {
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
  return router.handle(req, res, { db, role: 'Admin' }).then(() => ({
    status: res.statusCode,
    data: JSON.parse(res.body)
  }));
}

describe('NovaCRM Deals REST Routes', () => {
  const dirs = [];
  afterEach(() => {
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  it('lists deals with stage filtering and executes stage transitions', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-deals-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'crm.json'));
    const router = createApiRouter();
    registerDealRoutes(router);

    const listRes = await dispatch(router, db, 'GET', '/api/deals?stage=Proposal');
    expect(listRes.status).toBe(200);
    expect(listRes.data.items).toHaveLength(1);

    const moved = await dispatch(router, db, 'PATCH', '/api/deals/11/stage', { stage: 'Won' });
    expect(moved.status).toBe(200);
    expect(moved.data.stage).toBe('Won');
    expect(moved.data.probability).toBe(100);

    const badStage = await dispatch(router, db, 'PATCH', '/api/deals/11/stage', { stage: 'Bogus' });
    expect(badStage.status).toBe(422);
  });
});
