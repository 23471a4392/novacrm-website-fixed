import { describe, it, expect, afterEach } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createJsonDb } from '../server/db.js';
import { createApiRouter } from '../server/router.js';
import { registerTaskRoutes } from '../server/routes/tasks.js';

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

describe('NovaCRM Tasks REST Routes', () => {
  const dirs = [];
  afterEach(() => {
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  it('filters tasks by priority and toggles task completion', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-tasks-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'crm.json'));
    const router = createApiRouter();
    registerTaskRoutes(router);

    const high = await dispatch(router, db, 'GET', '/api/tasks?priority=High');
    expect(high.data.items).toHaveLength(2);

    const toggled = await dispatch(router, db, 'PATCH', '/api/tasks/21/toggle');
    expect(toggled.status).toBe(200);
    expect(toggled.data.status).toBe('Done');
  });
});
