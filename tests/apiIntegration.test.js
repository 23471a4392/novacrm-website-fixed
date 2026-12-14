import { describe, it, expect, afterEach } from '@jest/globals';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createAppServer } from '../server/index.js';

function request(port, method, reqPath, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method, headers: { 'Content-Type': 'application/json', ...headers } },
      res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');
          let json = null;
          try { json = JSON.parse(text); } catch { /* static text */ }
          resolve({ status: res.statusCode, headers: res.headers, text, json });
        });
      }
    );
    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

describe('NovaCRM Full HTTP Server Integration', () => {
  const servers = [];
  const dirs = [];

  afterEach(async () => {
    while (servers.length) {
      await new Promise(r => servers.pop().close(r));
    }
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  it('serves static HTML, blocks traversal, and executes full REST CRUD lifecycle over HTTP', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-http-'));
    dirs.push(dir);
    const { server } = createAppServer({ dbPath: path.join(dir, 'db.json'), signingKey: crypto.randomBytes(16).toString('hex') });
    servers.push(server);
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const { port } = server.address();

    const home = await request(port, 'GET', '/');
    expect(home.status).toBe(200);
    expect(home.text).toContain('NovaCRM');
    expect(home.headers['x-frame-options']).toBe('DENY');

    const traversal = await request(port, 'GET', '/server/db.js');
    expect(traversal.status).toBe(403);

    const health = await request(port, 'GET', '/api/health');
    expect(health.status).toBe(200);
    expect(health.json.ok).toBe(true);

    const auth = await request(port, 'POST', '/api/auth/token', { name: 'Priya', role: 'Admin' });
    const token = auth.json.token;

    const created = await request(port, 'POST', '/api/contacts', {
      name: 'HTTP Integration Contact',
      email: 'http@acme.example',
      status: 'Active'
    }, { Authorization: `Bearer ${token}` });
    expect(created.status).toBe(201);

    const analytics = await request(port, 'GET', '/api/analytics');
    expect(analytics.json.kpis.totalContacts).toBe(5);
  });
});
