import { describe, it, expect, afterEach } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createJsonDb } from '../server/db.js';
import { createApiRouter } from '../server/router.js';
import { registerContactRoutes } from '../server/routes/contacts.js';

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
  return router.handle(req, res, { db, role, actor: 'TestUser' }).then(() => ({
    status: res.statusCode,
    data: JSON.parse(res.body)
  }));
}

describe('NovaCRM Contacts REST Routes', () => {
  const dirs = [];
  afterEach(() => {
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  it('supports list filtering, validation errors, CRUD, RBAC, and audit logging', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-contacts-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'crm.json'));
    const router = createApiRouter();
    registerContactRoutes(router);

    const listRes = await dispatch(router, db, 'GET', '/api/contacts?status=Active');
    expect(listRes.status).toBe(200);
    expect(listRes.data.items.length).toBe(2);
    expect(listRes.data.items[0].leadScore).toBeGreaterThan(0);

    const badRes = await dispatch(router, db, 'POST', '/api/contacts', { name: '', email: 'invalid' });
    expect(badRes.status).toBe(422);

    const created = await dispatch(router, db, 'POST', '/api/contacts', {
      name: 'Neha Rao',
      email: 'neha@example.com',
      company: 'Nova Labs',
      status: 'Lead'
    });
    expect(created.status).toBe(201);
    const id = created.data.id;

    const denied = await dispatch(router, db, 'DELETE', `/api/contacts/${id}`, null, 'Rep');
    expect(denied.status).toBe(403);

    const deleted = await dispatch(router, db, 'DELETE', `/api/contacts/${id}`, null, 'Admin');
    expect(deleted.status).toBe(200);
    expect(db.readAll().auditLog.length).toBeGreaterThanOrEqual(2);
  });
});
