import { describe, it, expect, afterEach } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createJsonDb } from '../server/db.js';
import { createApiRouter } from '../server/router.js';
import { registerAccountRoutes } from '../server/routes/accounts.js';
import { registerProductRoutes } from '../server/routes/products.js';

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

describe('NovaCRM Accounts & Products REST Routes', () => {
  const dirs = [];
  afterEach(() => {
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  it('supports accounts tier enrichment and products CRUD validation', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-accprd-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'crm.json'));
    const router = createApiRouter();
    registerAccountRoutes(router);
    registerProductRoutes(router);

    const accRes = await dispatch(router, db, 'GET', '/api/accounts?region=APAC');
    expect(accRes.data.items).toHaveLength(1);
    expect(accRes.data.items[0].tier).toBe('Enterprise');

    const badPrd = await dispatch(router, db, 'POST', '/api/products', { name: 'Bad', sku: '', price: -1 });
    expect(badPrd.status).toBe(422);

    const okPrd = await dispatch(router, db, 'POST', '/api/products', {
      name: 'Analytics Add-on',
      sku: 'SKU-ANA-03',
      price: 499,
      category: 'Software'
    });
    expect(okPrd.status).toBe(201);
  });
});
