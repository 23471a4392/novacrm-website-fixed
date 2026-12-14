import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { createAppServer } from '../server/index.js';

function rawRequest(port, method, reqPath, rawBody = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      { hostname: '127.0.0.1', port, path: reqPath, method, headers: { 'Content-Type': 'application/json', ...headers } },
      res => {
        const chunks = [];
        res.on('data', c => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
      }
    );
    req.on('error', reject);
    if (rawBody !== null) req.write(rawBody);
    req.end();
  });
}

describe('HTTP server security, traversal, rate-limiting, and RBAC hardening', () => {
  const servers = [];
  const dirs = [];

  afterEach(async () => {
    while (servers.length) await new Promise(r => servers.pop().close(r));
    while (dirs.length) fs.rmSync(dirs.pop(), { recursive: true, force: true });
  });

  test('blocks traversal/internal paths, malformed JSON, unknown endpoints, and unauthorized roles', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-sec-'));
    dirs.push(dir);
    const { server } = createAppServer({ dbPath: path.join(dir, 'db.json'), signingKey: crypto.randomBytes(16).toString('hex') });
    servers.push(server);
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const { port } = server.address();

    const traversal = await rawRequest(port, 'GET', '/../../etc/passwd');
    expect(traversal.status).toBe(403);
    expect(traversal.headers['x-content-type-options']).toBe('nosniff');
    expect(traversal.headers['content-security-policy']).toContain("default-src 'self'");

    const serverLeak = await rawRequest(port, 'GET', '/server/auth.js');
    expect(serverLeak.status).toBe(403);

    const notFound = await rawRequest(port, 'GET', '/api/does-not-exist');
    expect(notFound.status).toBe(404);

    const badJson = await rawRequest(port, 'POST', '/api/contacts', '{broken-json');
    expect(badJson.status).toBe(400);

    const viewerWrite = await rawRequest(port, 'POST', '/api/contacts', JSON.stringify({ name: 'X' }), { 'X-NovaCRM-Role': 'Viewer' });
    expect(viewerWrite.status).toBe(403);

    const repAudit = await rawRequest(port, 'GET', '/api/audit', null, { 'X-NovaCRM-Role': 'Rep' });
    expect(repAudit.status).toBe(403);
  });

  test('enforces HTTP 429 rate limiting per client IP window', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'novacrm-rl-'));
    dirs.push(dir);
    const { server } = createAppServer({ dbPath: path.join(dir, 'db.json'), signingKey: crypto.randomBytes(16).toString('hex'), rateLimitMax: 2 });
    servers.push(server);
    await new Promise(r => server.listen(0, '127.0.0.1', r));
    const { port } = server.address();

    expect((await rawRequest(port, 'GET', '/api/health')).status).toBe(200);
    expect((await rawRequest(port, 'GET', '/api/health')).status).toBe(200);
    const throttled = await rawRequest(port, 'GET', '/api/health');
    expect(throttled.status).toBe(429);
    expect(JSON.parse(throttled.body).error).toContain('Too many requests');
  });
});
