import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createJsonDb } from '../server/db.js';
import { createApiRouter } from '../server/router.js';
import { registerNoteRoutes } from '../server/routes/notes.js';
import { registerActivityRoutes } from '../server/routes/activities.js';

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
  return router.handle(req, res, { db, role }).then(() => ({ status: res.statusCode, data: JSON.parse(res.body) }));
}

describe('notes & activities server routes', () => {
  const dirs = [];
  afterEach(() => {
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  test('creates, pins, queries, and deletes notes with RBAC checks', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-notes-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'db.json'));
    const router = createApiRouter();
    registerNoteRoutes(router);

    const created = await dispatch(router, db, 'POST', '/api/notes', { entityType: 'contact', entityId: '1', body: 'Met CFO' });
    expect(created.status).toBe(201);
    const id = created.data.id;

    const pinned = await dispatch(router, db, 'POST', `/api/notes/${id}/pin`);
    expect(pinned.status).toBe(200);
    expect(pinned.data.pinned).toBe(true);

    const list = await dispatch(router, db, 'GET', '/api/notes?entityType=contact&entityId=1');
    expect(list.data.items).toHaveLength(1);

    const denied = await dispatch(router, db, 'DELETE', `/api/notes/${id}`, null, 'Viewer');
    expect(denied.status).toBe(403);

    const del = await dispatch(router, db, 'DELETE', `/api/notes/${id}`);
    expect(del.status).toBe(200);
  });

  test('lists and records timeline activities with validation', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-act-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'db.json'));
    const router = createApiRouter();
    registerActivityRoutes(router);

    const invalid = await dispatch(router, db, 'POST', '/api/activities', { type: 'Call', text: '' });
    expect(invalid.status).toBe(422);

    const added = await dispatch(router, db, 'POST', '/api/activities', { type: 'Demo', text: 'Sandbox walkthrough' });
    expect(added.status).toBe(201);

    const demos = await dispatch(router, db, 'GET', '/api/activities?type=Demo');
    expect(demos.data.items).toHaveLength(1);
    expect(demos.data.items[0].text).toBe('Sandbox walkthrough');
  });
});
