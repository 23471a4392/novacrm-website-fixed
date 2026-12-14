import { describe, it, expect, afterEach } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { EventEmitter } from 'node:events';
import { createJsonDb } from '../server/db.js';
import { createApiRouter } from '../server/router.js';
import { registerCampaignRoutes } from '../server/routes/campaigns.js';
import { registerQuoteRoutes } from '../server/routes/quotes.js';
import { registerTicketRoutes } from '../server/routes/tickets.js';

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

describe('NovaCRM Campaigns, Quotes, and Tickets REST Routes', () => {
  const dirs = [];
  afterEach(() => {
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  it('handles campaigns ROI enrichment, quote status transitions, and ticket resolution', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-cqt-'));
    dirs.push(dir);
    const db = createJsonDb(path.join(dir, 'crm.json'));
    const router = createApiRouter();
    registerCampaignRoutes(router);
    registerQuoteRoutes(router);
    registerTicketRoutes(router);

    const cmp = await dispatch(router, db, 'GET', '/api/campaigns?channel=Webinar');
    expect(cmp.data.items[0].cpl).toBeGreaterThan(0);

    const qt = await dispatch(router, db, 'PATCH', '/api/quotes/601/status', { status: 'Accepted' });
    expect(qt.status).toBe(200);
    expect(qt.data.status).toBe('Accepted');

    const tk = await dispatch(router, db, 'PATCH', '/api/tickets/701/resolve', { resolutionNote: 'Cert renewed' });
    expect(tk.status).toBe(200);
    expect(tk.data.status).toBe('Resolved');
    expect(tk.data.resolutionNote).toBe('Cert renewed');
  });
});
